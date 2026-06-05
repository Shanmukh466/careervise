async function scrapeRSS(keyword) {
  const allJobs = [];

  // Remotive
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    const res = await fetch(
      `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keyword||'')}&limit=100`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    
    if (res.ok) {
      const data = await res.json();
      const jobs = (data.jobs||[]).map(j => ({
        external_id: `remotive-${j.id}`,
        title: j.title || '',
        company: j.company_name || '',
        location: j.candidate_required_location || 'Remote',
        description: (j.description||'').replace(/<[^>]*>/g,'').slice(0,5000),
        apply_url: j.url || '',
        posted_at: j.publication_date || new Date().toISOString(),
        source: 'Remotive',
        job_type: j.job_type || 'Full time',
        salary_min: 0,
        salary_max: 0,
        tags: j.tags || [],
        scraped_at: new Date().toISOString()
      }));
      console.log(`Remotive: ${jobs.length} jobs`);
      allJobs.push(...jobs);
    }
  } catch (e) {
    console.log(`Remotive error: ${e.message}`);
  }

  // Arbeitnow
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    const res = await fetch(
      `https://www.arbeitnow.com/api/job-board-api${keyword?`?search=${encodeURIComponent(keyword)}`:''}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    
    if (res.ok) {
      const data = await res.json();
      const jobs = (data.data||[]).slice(0,100).map(j => ({
        external_id: `arbeitnow-${j.slug}`,
        title: j.title || '',
        company: j.company_name || '',
        location: j.location || 'Remote',
        description: (j.description||'').replace(/<[^>]*>/g,'').slice(0,5000),
        apply_url: j.url || '',
        posted_at: j.created_at || new Date().toISOString(),
        source: 'Arbeitnow',
        job_type: j.job_type || 'Full time',
        salary_min: 0,
        salary_max: 0,
        tags: j.tags || [],
        scraped_at: new Date().toISOString()
      }));
      console.log(`Arbeitnow: ${jobs.length} jobs`);
      allJobs.push(...jobs);
    }
  } catch (e) {
    console.log(`Arbeitnow error: ${e.message}`);
  }

  // Jobicy
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    const res = await fetch(
      `https://jobicy.com/api/v2/remote-jobs?count=50${keyword?`&tag=${encodeURIComponent(keyword)}`:''}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    
    if (res.ok) {
      const data = await res.json();
      const jobs = (data.jobs||[]).map(j => ({
        external_id: `jobicy-${j.id}`,
        title: j.jobTitle || '',
        company: j.companyName || '',
        location: j.jobGeo || 'Remote',
        description: (j.jobDescription||'').replace(/<[^>]*>/g,'').slice(0,5000),
        apply_url: j.url || '',
        posted_at: j.pubDate || new Date().toISOString(),
        source: 'Jobicy',
        job_type: j.jobType || 'Full time',
        salary_min: 0,
        salary_max: 0,
        tags: j.jobIndustry || [],
        scraped_at: new Date().toISOString()
      }));
      console.log(`Jobicy: ${jobs.length} jobs`);
      allJobs.push(...jobs);
    }
  } catch (e) {
    console.log(`Jobicy error: ${e.message}`);
  }

  console.log(`RSS sources: ${allJobs.length} jobs scraped`);
  return allJobs;
}

module.exports = { scrapeRSS };
