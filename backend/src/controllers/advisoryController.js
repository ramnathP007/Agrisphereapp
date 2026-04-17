const axios = require('axios');
const db = require('../config/database');

// Weather service using Open-Meteo (free, no API key needed)
const getWeather = async (latitude, longitude) => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code&timezone=auto&forecast_days=7`;

  const response = await axios.get(url, { timeout: 10000 });
  return response.data;
};

exports.getWeatherForecast = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    const farm = await db.query(
      'SELECT latitude, longitude, name FROM farms WHERE id=$1',
      [farmId]
    );

    if (!farm.rows.length) return res.status(404).json({ error: 'Farm not found' });

    const { latitude, longitude } = farm.rows[0];

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Farm location not set. Please update farm coordinates.' });
    }

    // Check cache (1 hour)
    const cached = await db.query(
      `SELECT weather_data FROM weather_cache
       WHERE latitude=$1 AND longitude=$2 AND expires_at > NOW()
       ORDER BY fetched_at DESC LIMIT 1`,
      [latitude, longitude]
    );

    if (cached.rows.length) {
      return res.json({ ...cached.rows[0].weather_data, cached: true });
    }

    const weatherData = await getWeather(latitude, longitude);

    // Cache for 1 hour
    await db.query(
      `INSERT INTO weather_cache (latitude, longitude, weather_data, expires_at)
       VALUES ($1,$2,$3, NOW() + INTERVAL '1 hour')`,
      [latitude, longitude, JSON.stringify(weatherData)]
    );

    res.json(weatherData);
  } catch (err) {
    next(err);
  }
};

exports.getWeatherAlerts = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    const farm = await db.query(
      'SELECT latitude, longitude FROM farms WHERE id=$1',
      [farmId]
    );

    if (!farm.rows[0]?.latitude) {
      return res.json({ alerts: [] });
    }

    const { latitude, longitude } = farm.rows[0];
    const weatherData = await getWeather(latitude, longitude);

    const alerts = [];
    const daily = weatherData.daily;

    for (let i = 0; i < daily.time.length; i++) {
      const rain = daily.precipitation_sum[i];
      const maxTemp = daily.temperature_2m_max[i];
      const minTemp = daily.temperature_2m_min[i];
      const wind = daily.wind_speed_10m_max[i];

      if (rain > 50) alerts.push({ date: daily.time[i], type: 'heavy_rain', message: `Heavy rainfall expected: ${rain}mm`, severity: 'high' });
      if (maxTemp > 40) alerts.push({ date: daily.time[i], type: 'heat_wave', message: `Extreme heat: ${maxTemp}°C`, severity: 'high' });
      if (minTemp < 5) alerts.push({ date: daily.time[i], type: 'frost_risk', message: `Frost risk: ${minTemp}°C`, severity: 'medium' });
      if (wind > 50) alerts.push({ date: daily.time[i], type: 'high_wind', message: `High winds: ${wind} km/h`, severity: 'medium' });
    }

    res.json({ alerts });
  } catch (err) {
    next(err);
  }
};

// AI Advisory using Claude API
exports.getAIAdvice = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { question, context_type } = req.body;

    // Gather farm context
    const [farm, crops, livestock, recentTasks] = await Promise.all([
      db.query('SELECT * FROM farms WHERE id=$1', [farmId]),
      db.query(`SELECT crop_name, variety, status, area_acres, sowing_date, expected_harvest_date
                FROM crops WHERE farm_id=$1 AND status='active'`, [farmId]),
      db.query(`SELECT animal_type, COUNT(*) AS count, STRING_AGG(health_status, ', ') AS statuses
                FROM livestock WHERE farm_id=$1 GROUP BY animal_type`, [farmId]),
      db.query(`SELECT title, status, scheduled_date FROM tasks WHERE farm_id=$1
                ORDER BY scheduled_date DESC LIMIT 5`, [farmId]),
    ]);

    const farmContext = farm.rows[0];
    const contextSummary = `
Farm: ${farmContext?.name} (${farmContext?.farm_type || 'mixed'} farming)
Location: ${farmContext?.location || 'Not specified'}
Total Area: ${farmContext?.total_area_acres || 'Unknown'} acres

Active Crops: ${crops.rows.map(c => `${c.crop_name} (${c.area_acres} acres, sown ${c.sowing_date})`).join(', ') || 'None'}

Livestock: ${livestock.rows.map(l => `${l.count} ${l.animal_type}(s)`).join(', ') || 'None'}

Recent Tasks: ${recentTasks.rows.map(t => `${t.title} - ${t.status}`).join(', ') || 'None'}
    `.trim();

    // Call Claude API
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are AgriAdvisor, an expert agricultural advisor specializing in mixed farming in India. 
You provide practical, actionable advice on crop management, livestock care, pest control, irrigation, soil health, and market timing.
Always consider local Indian conditions, seasonal patterns, and cost-effective solutions.
Keep responses concise but thorough. Use bullet points for actionable steps.`,
        messages: [
          {
            role: 'user',
            content: `Farm Context:\n${contextSummary}\n\nQuestion: ${question}`
          }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
        },
        timeout: 30000,
      }
    );

    const aiResponse = response.data.content[0].text;

    // Log the advisory
    await db.query(
      `INSERT INTO ai_advisory_logs (farm_id, user_id, query, response, context_data)
       VALUES ($1,$2,$3,$4,$5)`,
      [farmId, req.user.id, question, aiResponse, JSON.stringify({ context_type, farmContext })]
    );

    res.json({ advice: aiResponse, context_used: contextSummary });
  } catch (err) {
    next(err);
  }
};

exports.getAdvisoryHistory = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT id, query, response, created_at FROM ai_advisory_logs
       WHERE farm_id=$1 ORDER BY created_at DESC LIMIT 20`,
      [farmId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};
