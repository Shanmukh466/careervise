require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

console.log('JobDatabase - URL:', supabaseUrl ? 'SET' : 'MISSING');
console.log('JobDatabase - Service Key:', supabaseKey ? 'SET' : 'MISSING');

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  },
  global: {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}` 
    }
  }
});

async function saveJobs(jobs) {
  if (!jobs || jobs.length === 0) {
    console.log('No jobs to save');
    return 0;
  }

  console.log(`Saving ${jobs.length} jobs to Supabase...`);
  let saved = 0;
  const batchSize = 50;

  for (let i = 0; i < jobs.length; i += batchSize) {
    const batch = jobs.slice(i, i + batchSize);
    try {
      const { data, error } = await supabase
        .from('scraped_jobs')
        .upsert(batch, { onConflict: 'external_id' });

      if (error) {
        console.error(`Batch ${Math.floor(i/batchSize)+1} error:`, error.message);
      } else {
        saved += batch.length;
        console.log(`Saved batch ${Math.floor(i/batchSize)+1}: ${batch.length} jobs (total: ${saved})`);
      }
    } catch (e) {
      console.error(`Batch exception:`, e.message);
    }
  }

  console.log(`Done! Saved ${saved}/${jobs.length} jobs`);
  return saved;
}

// Smarter keyword filter
function filterByKeyword(jobs, keyword) {
  if (!keyword || !keyword.trim()) return jobs;

  const kw = keyword.toLowerCase().trim();

  // Split into individual words, remove common stop words
  const stopWords = ['and', 'or', 'the', 'a', 'an', 'in', 'at', 'for', 'with', 'of'];
  const words = kw.split(/\s+/).filter(w => w.length > 1 && !stopWords.includes(w));

  return jobs.filter(job => {
    const title = (job.title || '').toLowerCase();
    const desc = (job.description || '').toLowerCase().slice(0, 1000);

    // Strategy 1: ANY word from search appears in title
    if (words.some(w => title.includes(w))) return true;

    // Strategy 2: Exact phrase in title or description
    if (title.includes(kw) || desc.includes(kw)) return true;

    // Strategy 3: Handle common variations
    const variations = {
      'full stack': ['fullstack', 'full-stack'],
      'fullstack': ['full stack', 'full-stack'],
      'java': ['java developer', 'java engineer', 'java spring'],
      'react': ['reactjs', 'react.js', 'react developer'],
      'node': ['nodejs', 'node.js'],
      'devops': ['dev ops', 'site reliability', 'sre'],
      'ml': ['machine learning', 'artificial intelligence'],
      'ai': ['artificial intelligence', 'machine learning'],
    };

    for (const [term, vars] of Object.entries(variations)) {
      if (kw.includes(term)) {
        if (vars.some(v => title.includes(v) || desc.includes(v))) return true;
      }
    }

    // Strategy 4: ALL words appear somewhere in title+description
    const fullText = title + ' ' + desc;
    if (words.length > 1 && words.every(w => fullText.includes(w))) return true;

    return false;
  });
}

// More lenient date filter
function filterByDate(jobs, dateFilter) {
  if (!dateFilter || dateFilter === 'all') return jobs;

  const hoursMap = {
    '1h': 1,
    '5h': 5,
    '24h': 24,
    '3d': 72,
    '7d': 168,
    '2w': 336,
    '30d': 720,
  };

  const hours = hoursMap[dateFilter];
  if (!hours) return jobs;

  // For short filters like 1h, 5h, 24h — be lenient with Greenhouse
  // because Greenhouse shows updated_at not posted_at
  const effectiveHours = hours < 24 ? hours * 3 : hours;
  const cutoff = new Date(Date.now() - effectiveHours * 60 * 60 * 1000);

  return jobs.filter(job => {
    try {
      return new Date(job.posted_at) >= cutoff;
    } catch {
      return true;
    }
  });
}

async function searchJobs({ keyword, country, days, limit, offset }) {
  try {
    // Fetch more results for smarter filtering
    const fetchLimit = Math.max((limit || 50) * 3, 200);
    
    let query = supabase
      .from('scraped_jobs')
      .select('*')
      .order('posted_at', { ascending: false })
      .limit(fetchLimit);

    // Filter by country/location first (database level)
    if (country && country !== 'all') {
      if (country === 'us') {
        query = query.or('location.ilike.%United States%,location.ilike.%Remote%,location.ilike.%USA%,location.ilike.%New York%,location.ilike.%California%,location.ilike.%Texas%');
      } else if (country === 'remote') {
        query = query.ilike('location', '%Remote%');
      }
    }

    const { data, error } = await query;
    if (error) throw error;
    
    let jobs = data || [];

    // Apply smarter keyword filter
    if (keyword && keyword.trim()) {
      jobs = filterByKeyword(jobs, keyword);
      
      // If less than 50 results, try word-by-word expansion
      if (jobs.length < 50) {
        const words = keyword.toLowerCase().split(' ')
          .filter(w => w.length > 3);

        const extraJobs = [];
        for (const word of words) {
          const matches = filterByKeyword(data || [], word);
          extraJobs.push(...matches);
        }

        // Combine and deduplicate
        const seen = new Set(jobs.map(j => j.external_id));
        for (const job of extraJobs) {
          if (!seen.has(job.external_id)) {
            seen.add(job.external_id);
            jobs.push(job);
          }
        }
        console.log(`After word-by-word expansion: ${jobs.length} jobs`);
      }
    }

    // Apply more lenient date filter
    if (days) {
      jobs = filterByDate(jobs, days.toString());
    }

    // Apply limit and offset
    const start = parseInt(offset) || 0;
    const end = start + (parseInt(limit) || 50);
    jobs = jobs.slice(start, end);

    return jobs;
  } catch (e) {
    console.error('Search error:', e.message);
    return [];
  }
}

async function getJobCount() {
  try {
    const { count, error } = await supabase
      .from('scraped_jobs')
      .select('*', { count: 'exact', head: true });
    if (error) return 0;
    return count || 0;
  } catch { return 0; }
}

module.exports = { saveJobs, searchJobs, getJobCount };
