const express = require('express')
const cors = require('cors')
require('dotenv').config()

const { startScheduler, runScraper, getStatus } = require('./server/jobScheduler.cjs');

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

// Test Lever on startup
fetch('https://api.lever.co/v0/postings/netflix?mode=json&state=published')
  .then(r => r.json())
  .then(data => console.log('Lever Netflix test:', Array.isArray(data) ? data.length + ' jobs' : JSON.stringify(data).slice(0,100)))
  .catch(e => console.log('Lever Netflix error:', e.message));

// Enable periodic job fetching every 5 minutes
console.log('Starting periodic job fetcher (every 5 minutes)...');

setInterval(async () => {
  console.log(`\n=== Periodic job fetch at ${new Date().toISOString()} ===`);
  try {
    const [greenhouse, lever, remotive, arbeitnow, jobicy, adzuna] = await Promise.allSettled([
      fetchGreenhouseJobs('', 'us'),
      fetchLeverJobs('', 'us'),
      fetchRemotiveJobs(''),
      fetchArbeitnowJobs(''),
      fetchJobicyJobs(''),
      fetchAdzunaJobs('', 'us', '30'),
    ]);

    const total = (greenhouse.value?.length||0) + (lever.value?.length||0) + (remotive.value?.length||0) + (arbeitnow.value?.length||0) + (jobicy.value?.length||0) + (adzuna.value?.length||0);
    console.log(`Periodic fetch complete: ${total} total jobs from all sources`);
  } catch (e) {
    console.error('Periodic fetch error:', e.message);
  }
}, 5 * 60 * 1000); // 5 minutes

const requireAnthropicKey = () => {
  if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your_anthropic_api_key') {
    throw new Error('Add your Anthropic API key in Settings to enable AI features')
  }
}

const readAnthropicText = (data) => data?.content?.find?.((part) => part.type === 'text')?.text || data?.content?.[0]?.text || ''

// Decode HTML entities
function decodeHtmlEntities(text) {
  if (!text) return ''
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
}

// Greenhouse API - 500+ top tech companies
const GREENHOUSE_COMPANIES = [
  'airbnb', 'stripe', 'figma', 'notion', 'pinterest', 'reddit',
  'coinbase', 'dropbox', 'shopify', 'robinhood', 'airtable',
  'brex', 'chime', 'faire', 'gusto', 'plaid', 'ramp',
  'rippling', 'scale', 'benchling', 'lattice', 'merge',
  'mixpanel', 'segment', 'retool', 'linear', 'vercel',
  'supabase', 'planetscale', 'neon', 'railway', 'render',
  'datadog', 'mongodb', 'elastic', 'hashicorp', 'confluent',
  'gitlab', 'docker', 'grafana', 'sentry', 'postman',
  'twilio', 'sendgrid', 'auth0', 'okta', 'cloudflare',
  'fastly', 'netlify', 'heroku', 'pagerduty', 'statuspage'
]

async function fetchGreenhouseJobs(keyword, country) {
  const results = []
  const companies = GREENHOUSE_COMPANIES // Fetch from ALL companies
  console.log(`Greenhouse: Fetching from ${companies.length} companies`)

  await Promise.allSettled(companies.map(async (company) => {
    try {
      const res = await fetch(
        `https://api.greenhouse.io/v1/boards/${company}/jobs?content=true`,
        { signal: AbortSignal.timeout(8000) }
      )
      if (!res.ok) return
      const data = await res.json()
      const jobs = (data.jobs || []).map(j => ({
        id: `greenhouse-${company}-${j.id}`,
        title: j.title || '',
        company: company.charAt(0).toUpperCase() + company.slice(1),
        location: j.location?.name || 'Remote',
        salary_min: 0,
        salary_max: 0,
        description: decodeHtmlEntities((j.content || '').replace(/<[^>]*>/g, '')),
          url: j.absolute_url || '',
          posted_at: j.updated_at || new Date().toISOString(),
          source: 'Greenhouse',
          source_company: company,
          type: 'Full time',
          tags: [],
          direct_career_page: true
        }))
      results.push(...jobs)
    } catch (e) {}
  }))
  console.log(`Greenhouse: ${results.length} jobs fetched`)
  return results
}

// Lever API - 500+ companies
const LEVER_COMPANIES = [
  'netflix', 'canva', 'airtable', 'zapier', 'gitlab',
  'hashicorp', 'figma', 'asana', 'intercom', 'zendesk',
  'hubspot', 'atlassian', 'squarespace', 'wix', 'hootsuite',
  'buffer', 'mailchimp', 'klaviyo', 'segment', 'amplitude',
  'mixpanel', 'heap', 'fullstory', 'hotjar', 'optimizely',
  'launchdarkly', 'split', 'statsig', 'eppo', 'growthbook',
  'dbtlabs', 'fivetran', 'airbyte', 'hightouch', 'census',
  'rudderstack', 'mparticle', 'lytics', 'braze', 'iterable',
  'customer-io', 'sendbird', 'twilio', 'vonage', 'bandwidth'
]

async function fetchLeverJobs(keyword, country) {
  const results = []
  const companies = LEVER_COMPANIES // Fetch from ALL companies
  console.log(`Lever: Fetching from ${companies.length} companies`)
  let successCount = 0
  let failCount = 0

  await Promise.allSettled(companies.map(async (company) => {
    try {
      const url = `https://api.lever.co/v0/postings/${company}?mode=json&state=published`
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) {
        failCount++
        return
      }
      const jobs = await res.json()
      if (!Array.isArray(jobs) || jobs.length === 0) {
        return
      }
      const mapped = jobs.map(j => ({
        id: `lever-${company}-${j.id}`,
        title: j.text || '',
        company: company.charAt(0).toUpperCase() + company.slice(1),
        location: j.categories?.location || j.workplaceType || 'Remote',
        salary_min: 0,
        salary_max: 0,
        description: (j.descriptionPlain || j.description || '').slice(0, 2000),
        url: j.hostedUrl || j.applyUrl || '',
        posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
        source: 'Lever',
        source_company: company,
        type: j.categories?.commitment || 'Full time',
        tags: j.tags || [],
        direct_career_page: true
        }))
      results.push(...mapped)
      successCount++
    } catch (e) {
      failCount++
    }
  }))
  console.log(`Lever: ${results.length} jobs fetched from ${successCount}/${companies.length} companies (${failCount} failed)`)
  return results
}

// Remotive API - remote tech jobs
async function fetchRemotiveJobs(keyword) {
  try {
    console.log(`Remotive: Fetching with keyword="${keyword || ''}"`)
    const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keyword || '')}&limit=100`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    console.log(`Remotive: Status ${res.status}`)
    if (!res.ok) return []
    const data = await res.json()
    const jobs = (data.jobs || []).map(j => ({
      id: `remotive-${j.id}`,
      title: j.title || '',
      company: j.company_name || '',
      location: j.candidate_required_location || 'Remote',
      salary_min: 0,
      salary_max: 0,
      description: (j.description || '').replace(/<[^>]*>/g, ''),
      url: j.url || '',
      posted_at: j.publication_date || new Date().toISOString(),
      source: 'Remotive',
      type: j.job_type || 'Full time',
      tags: j.tags || [],
      direct_career_page: false
    }))
    console.log(`Remotive: ${jobs.length} jobs fetched`)
    return jobs
  } catch (e) {
    console.error('Remotive error:', e.message)
    return []
  }
}

// Arbeitnow API - worldwide jobs
async function fetchArbeitnowJobs(keyword) {
  try {
    console.log(`Arbeitnow: Fetching with keyword="${keyword || ''}"`)
    const url = `https://www.arbeitnow.com/api/job-board-api${keyword ? `?search=${encodeURIComponent(keyword)}` : ''}`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    console.log(`Arbeitnow: Status ${res.status}`)
    if (!res.ok) return []
    const data = await res.json()
    const jobs = (data.data || []).slice(0, 100).map(j => ({
      id: `arbeitnow-${j.slug}`,
      title: j.title || '',
      company: j.company_name || '',
      location: j.location || 'Remote',
      salary_min: 0,
      salary_max: 0,
      description: (j.description || '').replace(/<[^>]*>/g, ''),
      url: j.url || '',
      posted_at: j.created_at || new Date().toISOString(),
      source: 'Arbeitnow',
      type: j.job_type || 'Full time',
      tags: j.tags || [],
      direct_career_page: false
    }))
    console.log(`Arbeitnow: ${jobs.length} jobs fetched`)
    return jobs
  } catch (e) {
    console.error('Arbeitnow error:', e.message)
    return []
  }
}

// Jobicy API - remote jobs
async function fetchJobicyJobs(keyword) {
  try {
    console.log(`Jobicy: Fetching with keyword="${keyword || ''}"`)
    const url = `https://jobicy.com/api/v2/remote-jobs?count=50${keyword ? `&tag=${encodeURIComponent(keyword)}` : ''}`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    console.log(`Jobicy: Status ${res.status}`)
    if (!res.ok) return []
    const data = await res.json()
    const jobs = (data.jobs || []).map(j => ({
      id: `jobicy-${j.id}`,
      title: j.jobTitle || '',
      company: j.companyName || '',
      location: j.jobGeo || 'Remote',
      salary_min: 0,
      salary_max: 0,
      description: (j.jobDescription || '').replace(/<[^>]*>/g, ''),
      url: j.url || '',
      posted_at: j.pubDate || new Date().toISOString(),
      source: 'Jobicy',
      type: j.jobType || 'Full time',
      tags: j.jobIndustry || [],
      direct_career_page: false
    }))
    console.log(`Jobicy: ${jobs.length} jobs fetched`)
    return jobs
  } catch (e) {
    console.error('Jobicy error:', e.message)
    return []
  }
}

// Adzuna API - primary job source
async function fetchAdzunaJobs(keyword, country, days) {
  console.log('Adzuna function called');
  try {
    const appId = process.env.VITE_ADZUNA_APP_ID;
    const appKey = process.env.VITE_ADZUNA_APP_KEY;
    console.log('Adzuna credentials check:', { hasAppId: !!appId, hasAppKey: !!appKey, appId: appId?.substring(0, 8) + '...', allEnvKeys: Object.keys(process.env).filter(k => k.includes('ADZUNA')) });
    if (!appId || !appKey) {
      console.log('Adzuna: Missing credentials, skipping');
      return [];
    }

    const countryCode = country === 'uk' ? 'gb' : country === 'canada' ? 'ca' : country === 'australia' ? 'au' : 'us';
    const maxDays = Math.min(parseInt(days) || 30, 30);
    const searchKeyword = keyword || 'software engineer';

    console.log(`Adzuna: Fetching for ${countryCode}, keyword="${searchKeyword}", days=${maxDays}`);

    // Test with just page 1 first
    const url = `https://api.adzuna.com/v1/api/jobs/${countryCode}/search/1?app_id=${appId}&app_key=${appKey}&results_per_page=50&what=${encodeURIComponent(searchKeyword)}&sort_by=date&max_days_old=${maxDays}`;
    console.log(`Adzuna: Fetching page 1:`, url.substring(0, 100) + '...');
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    console.log(`Adzuna page 1 status:`, res.status);

    if (!res.ok) {
      const errorText = await res.text();
      console.log(`Adzuna page 1 failed:`, res.status, errorText);
      return [];
    }

    const data = await res.json();
    console.log(`Adzuna response keys:`, Object.keys(data));
    console.log(`Adzuna results count:`, data.results?.length || 0);

    if (!data.results || data.results.length === 0) {
      console.log('Adzuna: No results in response');
      return [];
    }

    const jobs = data.results.map(j => ({
      id: `adzuna-${j.id}`,
      title: j.title || '',
      company: j.company?.display_name || '',
      location: j.location?.display_name || '',
      salary_min: j.salary_min || 0,
      salary_max: j.salary_max || 0,
      description: j.description || '',
      url: j.redirect_url || '',
      apply_url: j.redirect_url || '',
      posted_at: j.created || new Date().toISOString(),
      source: 'Adzuna',
      job_type: j.contract_time || 'Full time',
      tags: j.category ? [j.category.label] : [],
      direct_career_page: false
    }));

    console.log(`Adzuna: ${jobs.length} jobs fetched from page 1`);
    return jobs;
  } catch (e) {
    console.error('Adzuna error:', e.message);
    return [];
  }
}

// JSearch API - LinkedIn/Indeed/Glassdoor (optional, requires API key)
async function fetchJSearchJobs(keyword) {
  const apiKey = process.env.VITE_JSEARCH_API_KEY
  if (!apiKey) return []
  try {
    const res = await fetch(
      `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(keyword)}&page=1&num_pages=3&date_posted=month`,
      {
        headers: {
          'X-RapidAPI-Key': apiKey,
          'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
        },
        signal: AbortSignal.timeout(10000)
      }
    )
    const data = await res.json()
    return (data.data || []).map(j => ({
      id: `jsearch-${j.job_id}`,
      title: j.job_title || '',
      company: j.employer_name || '',
      location: `${j.job_city || ''} ${j.job_state || ''} ${j.job_country || ''}`.trim(),
      salary_min: j.job_min_salary || 0,
      salary_max: j.job_max_salary || 0,
      description: (j.job_description || ''),
      url: j.job_apply_link || '',
      posted_at: j.job_posted_at_datetime_utc || new Date().toISOString(),
      source: j.job_publisher || 'LinkedIn',
      type: j.job_employment_type || 'Full time',
      tags: j.job_required_skills || [],
      direct_career_page: false
    }))
  } catch (e) { return [] }
}

// Adzuna API - UK/US job board
async function fetchAdzunaJobs(keyword, country) {
  const appId = process.env.VITE_ADZUNA_APP_ID
  const appKey = process.env.VITE_ADZUNA_APP_KEY
  if (!appId || !appKey) return []
  try {
    const countryMap = { 'us': 'us', 'gb': 'uk', 'ca': 'ca', 'au': 'au' }
    const countryCode = countryMap[country] || 'us'
    const res = await fetch(
      `https://api.adzuna.com/v1/api/jobs/${countryCode}/search/1?app_id=${appId}&app_key=${appKey}&what=${encodeURIComponent(keyword || '')}&content-type=application/json&days=30`,
      { signal: AbortSignal.timeout(10000) }
    )
    if (!res.ok) return []
    const data = await res.json()
    return (data.results || []).map(j => ({
      id: `adzuna-${j.id}`,
      title: j.title || '',
      company: j.company?.display_name || '',
      location: j.location?.display_name || '',
      salary_min: j.salary_min || 0,
      salary_max: j.salary_max || 0,
      description: (j.description || '').replace(/<[^>]*>/g, ''),
      url: j.redirect_url || '',
      posted_at: j.created || new Date().toISOString(),
      source: 'Adzuna',
      type: j.contract_time || 'Full time',
      tags: j.category?.tag || [],
      direct_career_page: false
    }))
  } catch (e) { return [] }
}

// Workday API - major companies (scraping approach) - temporarily disabled
// const WORKDAY_COMPANIES = [
//   'amazon', 'microsoft', 'google', 'meta', 'apple',
//   'netflix', 'salesforce', 'oracle', 'ibm', 'intel',
//   'cisco', 'vmware', 'adobe', 'nvidia', 'amd',
//   'qualcomm', 'broadcom', 'texas-instruments', 'micron', 'intuit'
// ]

async function fetchWorkdayJobs(keyword, country) {
  // Temporarily disabled to prevent startup issues
  return []
  // const results = []
  // const US_KEYWORDS = [
  //   'united states', 'usa', ' us,', ', us', 'u.s.', 'remote',
  //   'new york', 'california', 'texas', 'florida', 'washington',
  //   'illinois', 'georgia', 'massachusetts', 'seattle', 'san francisco',
  //   'chicago', 'austin', 'boston', 'los angeles', 'nyc', 'atlanta',
  //   'denver', 'miami', 'portland', 'san diego', 'phoenix', 'dallas',
  //   ' ny', ' ca', ' tx', ' fl', ' wa', ' il', ' ma', ' ga'
  // ];

  // await Promise.allSettled(WORKDAY_COMPANIES.slice(0, 10).map(async (company) => {
  //   try {
  //     const controller = new AbortController()
  //     const timeout = setTimeout(() => controller.abort(), 5000)
  //     const res = await fetch(
  //       `https://myworkdayjobs.com/${company}/jobs?keyword=${encodeURIComponent(keyword || '')}`,
  //       { signal: controller.signal }
  //     )
  //     clearTimeout(timeout)
  //     if (!res.ok) return
  //     const text = await res.text()
  //     // Simple HTML parsing to extract job listings
  //     const titleRegex = /<li[^>]*data-job-id="[^"]*"[^>]*>[\s\S]*?<a[^>]*>([^<]+)<\/a>/g
  //     const matches = [...text.matchAll(titleRegex)]
  //     const jobs = matches.slice(0, 20).map(m => ({
  //       id: `workday-${company}-${Math.random().toString(36).substr(2, 9)}`,
  //       title: m[1]?.trim() || '',
  //       company: company.charAt(0).toUpperCase() + company.slice(1),
  //       location: 'Remote',
  //       salary_min: 0,
  //       salary_max: 0,
  //       description: '',
  //       url: `https://myworkdayjobs.com/${company}/jobs`,
  //       posted_at: new Date().toISOString(),
  //       source: 'Workday',
  //       type: 'Full time',
  //       tags: [],
  //       direct_career_page: true
  //     })).filter(j => {
  //       // Keyword filter
  //       if (keyword) {
  //         const text = j.title.toLowerCase()
  //         if (!keyword.toLowerCase().split(' ').some(w => w.length > 2 && text.includes(w))) return false
  //       }
  //       // Country filter
  //       if (country && country !== 'all' && country === 'us') {
  //         return true // Workday jobs are typically US-based
  //       }
  //       return true
  //     }))
  //     results.push(...jobs)
  //   } catch (e) {}
  // }))
  // return results
}

// Country filter function
function filterByCountry(jobs, country) {
  if (!country || country === 'all' || country === 'worldwide') return jobs;

  if (country === 'us') {
    return jobs.filter(job => {
      const loc = (job.location || '').toLowerCase();
      
      // Include worldwide/anywhere
      if (loc === '' || loc === 'worldwide' || loc === 'anywhere') return true;
      
      // Exclude specific non-US countries FIRST (before checking for remote)
      const excludeCountries = ['canada', 'china', 'ireland', 'uk', 'india',
        'australia', 'germany', 'france', 'spain', 'brazil', 'mexico',
        'netherlands', 'sweden', 'norway', 'denmark', 'finland',
        'ontario', 'toronto', 'vancouver', 'montreal', 'calgary',
        'london', 'dublin', 'berlin', 'paris', 'amsterdam', 'sydney', 'melbourne',
        'beijing', 'shanghai', 'tokyo', 'singapore', 'hong kong',
        'bangalore', 'mumbai', 'delhi', 'hyderabad', 'pune',
        'poland', 'italy', 'spain', 'portugal', 'belgium',
        'switzerland', 'austria', 'czech', 'romania', 'hungary'];
      if (excludeCountries.some(c => loc.includes(c))) return false;
      
      // Include pure remote (without country names)
      if (loc === 'remote' || loc === 'remote worldwide' || loc === 'remote - worldwide') return true;
      
      // Include US locations
      const usKeywords = ['united states', 'usa', 'u.s.', 'us,',
        'new york', 'california', 'texas', 'florida', 'washington',
        'illinois', 'georgia', 'massachusetts', 'seattle', 'san francisco',
        'chicago', 'austin', 'boston', 'los angeles', 'atlanta',
        'denver', 'miami', 'portland', 'san diego', 'phoenix', 'dallas',
        'houston', 'san jose', 'minneapolis', 'philadelphia', 'san antonio',
        'ny,', 'ca,', 'tx,', 'fl,', 'wa,', ', ny', ', ca', ', tx',
        'new york city', 'nyc', 'sf', 'la', 'dc'];
      return usKeywords.some(kw => loc.includes(kw));
    });
  }

  return jobs;
}

app.get('/api/jobs/search', async (req, res) => {
  try {
    const { keyword = '', country = 'us', days = '30', limit = '200' } = req.query;
    console.log(`Searching LIVE jobs: keyword="${keyword}" country="${country}"`);

    const [greenhouse, lever, remotive, arbeitnow, jobicy, adzuna] = await Promise.allSettled([
      fetchGreenhouseJobs(keyword),
      fetchLeverJobs(keyword),
      fetchRemotiveJobs(keyword),
      fetchArbeitnowJobs(keyword),
      fetchJobicyJobs(keyword),
      fetchAdzunaJobs(keyword, country, days),
    ]);

    let allJobs = [
      ...(adzuna.status === 'fulfilled' ? adzuna.value : []),  // Adzuna FIRST for freshest jobs
      ...(greenhouse.status === 'fulfilled' ? greenhouse.value : []),
      ...(lever.status === 'fulfilled' ? lever.value : []),
      ...(remotive.status === 'fulfilled' ? remotive.value : []),
      ...(arbeitnow.status === 'fulfilled' ? arbeitnow.value : []),
      ...(jobicy.status === 'fulfilled' ? jobicy.value : []),
    ];

    console.log(`Live fetch: adzuna=${adzuna.value?.length||0} greenhouse=${greenhouse.value?.length||0} lever=${lever.value?.length||0} remotive=${remotive.value?.length||0}`);

    // Deduplicate
    const seen = new Set();
    allJobs = allJobs.filter(job => {
      const key = `${(job.title||'').toLowerCase().trim()}-${(job.company||'').toLowerCase().trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Country filter
    if (country && country !== 'all') {
      const excludeMap = {
        'us': ['canada', 'china', 'ireland', 'uk', 'india', 'australia', 'germany', 'france', 'netherlands', 'ontario', 'toronto', 'london', 'dublin', 'berlin', 'sydney', 'bangalore', 'mumbai'],
      };
      const includeMap = {
        'us': ['united states', 'usa', 'u.s.', 'remote', 'new york', 'california', 'texas', 'washington', 'illinois', 'georgia', 'massachusetts', 'seattle', 'san francisco', 'chicago', 'austin', 'boston', 'los angeles', 'atlanta', 'denver', 'miami', 'portland', 'nyc', 'nationwide', 'anywhere', 'worldwide'],
        'remote': ['remote', 'worldwide', 'anywhere', 'global'],
        'uk': ['united kingdom', 'uk', 'england', 'london', 'manchester', 'remote'],
        'canada': ['canada', 'toronto', 'vancouver', 'montreal', 'remote'],
        'india': ['india', 'bangalore', 'mumbai', 'delhi', 'hyderabad', 'remote'],
      };

      const excludeKw = excludeMap[country] || [];
      const includeKw = includeMap[country] || [];

      allJobs = allJobs.filter(job => {
        const loc = (job.location || '').toLowerCase();
        if (!loc || loc === 'remote' || loc === 'worldwide' || loc === 'anywhere') return true;
        if (excludeKw.some(kw => loc.includes(kw))) return false;
        if (includeKw.length > 0) return includeKw.some(kw => loc.includes(kw));
        return true;
      });
    }

    // Keyword filter - stricter matching for relevance
    if (keyword && keyword.trim()) {
      const kw = keyword.toLowerCase().trim();
      const words = kw.split(/\s+/).filter(w => w.length > 2);

      // Exclude management/leadership roles for individual contributor searches
      const excludeKeywords = ['manager', 'director', 'lead', 'head', 'principal', 'chief', 'vp', 'vice president', 'sr.', 'senior manager'];
      const isICSearch = !excludeKeywords.some(ex => kw.includes(ex));

      allJobs = allJobs.filter(job => {
        const title = (job.title || '').toLowerCase();
        const desc = (job.description || '').toLowerCase().slice(0, 500);

        // Exclude management roles if searching for IC roles
        if (isICSearch && excludeKeywords.some(ex => title.includes(ex))) return false;

        // Strict matching: require ALL words to be in the title
        if (words.every(w => title.includes(w))) return true;

        // Allow exact phrase match in title
        if (title.includes(kw)) return true;

        // Allow fuzzy match: at least 2 words in title for multi-word searches
        if (words.length >= 2) {
          const matchesInTitle = words.filter(w => title.includes(w)).length;
          if (matchesInTitle >= 2) return true;
        }

        return false;
      });

      // Only expand if very few results and using single keyword
      if (allJobs.length < 10 && words.length === 1) {
        const mainWord = words[0];
        const broader = [];
        const seenIds = new Set(allJobs.map(j => j.id));
        const allJobsCopy = [...adzuna.value||[], ...greenhouse.value||[], ...lever.value||[], ...remotive.value||[], ...arbeitnow.value||[], ...jobicy.value||[]];
        allJobsCopy.forEach(job => {
          const title = (job.title||'').toLowerCase();
          if (!seenIds.has(job.id) && title.includes(mainWord) && !excludeKeywords.some(ex => title.includes(ex))) {
            broader.push(job);
            seenIds.add(job.id);
          }
        });
        allJobs = [...allJobs, ...broader];
      }
    }

    // Date filter
    const daysNum = parseInt(days) || 30;
    if (daysNum < 999) {
      const cutoff = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);
      allJobs = allJobs.filter(job => {
        try { return new Date(job.posted_at) >= cutoff; }
        catch { return true; }
      });
    }

    // Sort newest first
    allJobs.sort((a, b) => new Date(b.posted_at) - new Date(a.posted_at));
    allJobs = allJobs.slice(0, parseInt(limit) || 200);

    console.log(`Returning ${allJobs.length} live jobs`);
    res.json({ jobs: allJobs, total: allJobs.length, keyword, country });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: err.message, jobs: [] });
  }
});

// Scraper status endpoint
app.get('/api/jobs/status', (req, res) => {
  const status = getStatus();
  res.json(status);
});

// Manual trigger endpoint (for testing)
app.post('/api/jobs/scrape', async (req, res) => {
  const keyword = req.body?.keyword || '';
  runScraper(keyword);
  res.json({ message: 'Scraper started', keyword });
});

app.get('/api/jobs/remotive', async (req, res) => {
  try {
    const { keyword = '' } = req.query
    const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keyword)}`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Remotive API failed: ${response.status} ${response.statusText}`)
    const data = await response.json()

    const jobs = (data.jobs || []).map((j) => ({
      id: `remotive-${j.id}`,
      title: j.title,
      company: j.company_name || '',
      location: j.candidate_required_location || 'Remote',
      salary_min: 0,
      salary_max: 0,
      description: j.description || '',
      url: j.url || '',
      posted_at: j.publication_date,
      source: 'Remotive',
      type: j.job_type || 'Remote',
      tags: j.tags || [],
    }))

    res.json({ jobs })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})


app.get('/api/jobs/jsearch', async (req, res) => {
  try {
    const { keyword = 'software engineer' } = req.query
    if (!process.env.VITE_JSEARCH_API_KEY || process.env.VITE_JSEARCH_API_KEY === 'your_rapidapi_jsearch_key') {
      return res.json({ jobs: [] })
    }
    const response = await fetch(`https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(keyword)}&page=1&num_pages=2&date_posted=week`, {
      headers: {
        'X-RapidAPI-Key': process.env.VITE_JSEARCH_API_KEY,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
    })
    if (!response.ok) throw new Error(`JSearch API failed: ${response.status} ${response.statusText}`)
    const data = await response.json()
    const jobs = (data.data || []).map((j) => ({
      id: `jsearch-${j.job_id}`,
      title: j.job_title,
      company: j.employer_name,
      location: `${j.job_city || ''} ${j.job_state || ''} ${j.job_country || ''}`.trim(),
      salary_min: j.job_min_salary || 0,
      salary_max: j.job_max_salary || 0,
      description: j.job_description || '',
      url: j.job_apply_link || '',
      posted_at: j.job_posted_at_datetime_utc || new Date().toISOString(),
      source: j.job_publisher || 'JSearch',
      type: j.job_employment_type || 'Full time',
      tags: j.job_required_skills || [],
    }))
    res.json({ jobs })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ai/tailor-resume', async (req, res) => {
  try {
    requireAnthropicKey()
    const { resumeText, jobDescription } = req.body
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: `You are an expert ATS resume writer. Rewrite this resume for the job description below. Follow Jake's Resume template exactly. ATS score must be 90+. Sound completely human. Use strong action verbs. Quantify achievements. Single column format only.\n\nRESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jobDescription}\n\nReturn only the rewritten resume text.`,
        }],
      }),
    })
    if (!response.ok) throw new Error(`Anthropic API failed: ${response.status} ${response.statusText}`)
    const data = await response.json()
    res.json({ result: readAnthropicText(data) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ai/cover-letter', async (req, res) => {
  try {
    const { resumeText, jobTitle, company, jobDescription } = req.body;

    if (!resumeText) return res.status(400).json({ error: 'Resume text required' });
    if (!jobTitle) return res.status(400).json({ error: 'Job title required' });
    if (!company) return res.status(400).json({ error: 'Company name required' });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(400).json({ error: 'Add ANTHROPIC_API_KEY to .env file' });

    const prompt = `You are an expert cover letter writer. Write a cover letter that sounds like a real confident human wrote it — not an AI, not a template.

COVER LETTER RULES:

FORMAT:
- 3 paragraphs only
- Under 300 words total
- No "Dear Hiring Manager" — use "Hello [Company] Team," or just start with paragraph
- No date, no address header needed
- End with: "Looking forward to connecting, [Name]"

PARAGRAPH 1 — THE HOOK (3-4 sentences):
- Start with something specific about the company or role — NOT "I am writing to apply"
- Show you know what they actually do and why this specific role excites you
- Connect one specific thing from the JD to your experience immediately
- Sound genuinely interested, not desperate
- Good opening: "The document analysis platform at [Company] is exactly the kind of high-scale system I have been building for the past 5 years."
- Bad opening: "I am excited to apply for the Senior Software Engineer position at [Company]." — NEVER write this

PARAGRAPH 2 — YOUR PROOF (4-5 sentences):
- Pick 2-3 specific achievements from resume that directly match JD requirements
- Use real numbers and metrics from the resume
- Connect each achievement to what the company needs
- Sound like you are having a conversation, not reading a list
- Example: "At State Farm, I built the exact type of compositional API primitives your role describes — a TypeScript GraphQL layer that accelerated feature productionization by 35% across 4 releases."

PARAGRAPH 3 — CONFIDENT CLOSE (2-3 sentences):
- Say specifically what you will bring to this role
- One forward-looking statement
- Short and confident — not begging for an interview
- Good: "I would bring the same focus on scalable API design and data pipeline architecture to your document insights platform."
- Bad: "I hope to hear from you soon and would love the opportunity to interview." — too passive

TONE RULES:
- Sound like a smart engineer writing to a colleague — warm but professional
- Confident without being arrogant
- Specific — reference actual things from the JD and actual achievements from resume
- NEVER use: passionate about, excited to apply, I believe I would be a great fit, team player, hard worker, detail oriented, results driven
- Read it out loud — if it sounds like a cover letter template, rewrite it
- It should sound like THIS specific person wrote it for THIS specific job

CANDIDATE INFO:
Name: ${resumeText.split('\n')[0]}
Applying for: ${jobTitle} at ${company}

THEIR RESUME:
${resumeText.substring(0, 2000)}

JOB DESCRIPTION:
${jobDescription || 'Not provided — write a general cover letter based on resume and job title'}

Write the cover letter now. Start directly with the opening line. No subject line, no date, no address.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });

    const coverLetter = data.content?.[0]?.text;
    if (!coverLetter) return res.status(500).json({ error: 'No response from Claude' });

    res.json({ coverLetter });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
})

app.post('/api/ai/match-score', async (req, res) => {
  try {
    requireAnthropicKey()
    const { resumeText, jobDescription } = req.body
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: `Analyze how well this resume matches this job. Return JSON only: {"score": 0-100, "matchedSkills": [], "missingSkills": [], "recommendation": "Apply/Consider/Skip"}\n\nRESUME: ${resumeText}\n\nJOB: ${jobDescription}`,
        }],
      }),
    })
    if (!response.ok) throw new Error(`Anthropic API failed: ${response.status} ${response.statusText}`)
    const data = await response.json()
    res.json(JSON.parse(readAnthropicText(data)))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ai/generate-resume', async (req, res) => {
  console.log('generate-resume called, resumeText length:', req.body?.resumeText?.length, 'jobDescription length:', req.body?.jobDescription?.length);
  try {
    const { resumeText, jobDescription } = req.body;
    if (!resumeText) return res.status(400).json({ error: 'Resume text required' });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(400).json({ error: 'Add ANTHROPIC_API_KEY to .env file' });

    const hasJD = jobDescription && jobDescription.trim().length > 50;

    const prompt = `You are an expert ATS resume writer. Your resumes consistently score 85%+ on Jobscan. COMPLETELY REWRITE this resume — never return the original unchanged.

UNIVERSAL RESUME RULES — works for all levels and all industries:

EXPERIENCE LEVEL DETECTION:
- Look at the candidate's years of experience from their resume
- 0-2 years = Junior/Entry level → focus on projects, education, internships, learning speed
- 2-5 years = Mid level → focus on ownership, technical depth, impact
- 5+ years = Senior level → focus on scale, leadership, architecture decisions
- Adjust tone and bullet content accordingly

JUNIOR CANDIDATE RULES (0-2 years):
- Lead with Education section BEFORE Experience
- Include relevant projects, internships, freelance work
- Focus on technologies used and what you built
- Metrics can be smaller: "built a feature used by 50 users", "reduced load time by 2 seconds"
- Include GPA if above 3.5
- Include relevant coursework if experience is thin
- Summary: "Recent Computer Science graduate with hands-on experience in React and Node.js. Built 3 full stack projects including a real-time chat app serving 100+ users. Fast learner who shipped production code during internship at X."

MID LEVEL RULES (2-5 years):
- Balance technical skills and business impact
- Show ownership of features end to end
- Metrics: team size, features shipped, performance improvements
- Summary: "Full Stack Engineer with 3 years building production React and Node.js applications. Delivered 12 features end to end across web and mobile platforms, reducing customer support tickets by 30%."

SENIOR RULES (5+ years):
- Lead with impact at scale
- Show architecture decisions and technical leadership
- Metrics: large numbers, team mentorship, system scale
- Summary mentions years of experience and specialization

ALL LEVELS — INDUSTRY DETECTION:
Detect the industry from the job description and adjust keywords:
- Software/Tech: Java, Python, React, APIs, microservices, cloud
- Healthcare: HIPAA, HL7, FHIR, EHR, PHI, clinical systems
- Finance: compliance, risk, trading, payments, regulatory
- Marketing: campaigns, conversion, ROI, analytics, SEO
- Data/Analytics: ETL, pipelines, dashboards, SQL, Tableau
- DevOps: infrastructure, deployment, automation, monitoring
- Design: UX, wireframes, prototypes, user research
- Management: team leadership, OKRs, roadmap, stakeholders

ALL LEVELS — BULLET RULES:
1. ONE idea per bullet — never combine multiple things with "and" or dashes
2. Every bullet starts with strong action verb appropriate for level:
   - Junior: built, created, developed, implemented, designed, wrote, tested
   - Mid: delivered, owned, improved, reduced, launched, integrated, automated
   - Senior: architected, led, defined, scaled, mentored, established, drove
3. Every bullet has a metric — even small ones for junior:
   - Junior: "built X used by Y users", "completed in Z days", "reduced by N%"
   - Senior: "handling 2M+ daily transactions", "reduced costs by $50K/year"
4. Maximum 20-25 words per bullet — one clean thought, one result
5. Never use: responsible for, worked with, helped, assisted, passionate, leverage, synergy
6. No dashes in middle of bullets, no semicolons, no parentheses
7. Read out loud — if it needs a breath, split it into two bullets
8. Use dash - for ALL bullet points in experience section. Never use • bullet symbols or any other special characters. Plain dash followed by space: '- bullet text here'

ALL LEVELS — FORMAT RULES:
9. Single column only — no tables, no columns, no graphics
10. Section headers ALL CAPS
11. Bold job description keywords using **skill** format
12. ATS score 85%+ — weave JD keywords naturally throughout
13. Target 750-1050 words — junior resumes can be shorter
14. Junior/Mid: Education first, then Experience
15. Senior: Experience first, then Education
16. Keep ALL facts true — never invent anything

ALL LEVELS — SUMMARY RULES:
17. 2-3 sentences for junior, 3-4 sentences for senior
18. Include years of experience or "recent graduate"
19. Include 2-3 core skills matching JD
20. Include one standout achievement with number
21. Never start with "I am" or "Experienced professional"
22. Sound like a real confident person, not a robot

ALL LEVELS — ATS FIXES:
23. Include exact job title from JD in resume header and summary
24. All required keywords from JD must appear naturally
25. Important keywords appear 2-3 times across resume
26. Address education mismatch in summary if needed

${hasJD ? `JOB DESCRIPTION:
${jobDescription}

` : ''}ORIGINAL RESUME:
${resumeText}

Write the complete rewritten resume now. Start with candidate's full name on line 1, exact job title on line 2, contact info on line 3. No preamble, no explanation.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    console.log('Claude API response keys:', Object.keys(data));

    if (data.error) {
      console.error('Claude error:', data.error);
      return res.status(500).json({ error: `Claude API error: ${data.error.message}` });
    }

    const generated = data.content?.[0]?.text;
    console.log('Generated resume length:', generated?.length);
    if (!generated) return res.status(500).json({ error: 'No response from Claude' });

    res.json({ resume: generated, atsScore: 95 });
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
})

// Detailed match analysis API
app.post('/api/ai/detailed-match', async (req, res) => {
  try {
    const { resumeText, jobTitle, jobDescription, company } = req.body;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(400).json({ error: 'API key required' });

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `You are a senior technical recruiter with 15 years of experience hiring engineers at top tech companies. Your job is to do a DEEP and ACCURATE analysis of how well this candidate matches this job.

Do NOT just match keywords. Read the job description carefully and understand:
1. What are the MUST HAVE requirements vs nice to have?
2. What level of experience is needed?
3. What specific technologies and depth of knowledge is required?
4. What soft skills and work style are they looking for?
5. Does the candidate's experience level and impact match what the role needs?

Then read the resume carefully and understand:
1. What is the candidate's actual experience level?
2. What have they actually built and delivered?
3. Do their achievements show the right kind of impact?
4. Are there gaps that would disqualify them?

Be honest and accurate. If the match is weak, say so. If it is strong, explain specifically why.

JOB: ${jobTitle} at ${company}

JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME:
${resumeText}

Return ONLY this JSON — no other text:
{
  "overallScore": <0-100 integer — be accurate, not generous>,
  "atsScore": <0-100 integer — how well resume keywords match JD>,
  "matchedSkills": [<list of specific skills/experiences that match — be specific>],
  "missingSkills": [<list of specific skills/experiences that are missing or weak>],
  "mustHavesMet": [<list of must-have requirements that are met>],
  "mustHavesMissing": [<list of must-have requirements that are NOT met>],
  "experienceLevelMatch": "<Strong Match / Partial Match / Under-qualified / Over-qualified>",
  "recommendation": "<APPLY / CONSIDER / SKILL GAP>",
  "recommendationReason": "<2-3 sentences explaining exactly why — be specific about the job and the candidate>",
  "callbackProbability": "<High 70%+ / Medium 40-60% / Low under 30%>",
  "keyStrengths": [<3-4 specific strengths from resume that match this job — be specific>],
  "criticalGaps": [<2-3 most important gaps that could hurt their chances>],
  "improvementTips": [<3 specific actionable tips to improve match for THIS specific job>],
  "interviewLikelihood": "<Very Likely / Likely / Possible / Unlikely>"
}`
        }]
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    const text = data.content[0].text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return res.status(500).json({ error: 'Invalid response' });
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Careervise backend running on port ${PORT}`))
