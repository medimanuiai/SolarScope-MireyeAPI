// Compare Mireye direct vs local /api/ask for sample coords
const coordsList = [
  { lat: 37.7749, lng: -122.4194 }, // SF
  { lat: 34.0522, lng: -118.2437 }, // LA
  { lat: 40.7128, lng: -74.0060 }, // NY
  { lat: 41.8781, lng: -87.6298 }, // Chicago
  { lat: 29.7604, lng: -95.3698 }, // Houston
];

const question = "Provide a concise site summary for solar suitability.";

async function callMireyeDirect(coords){
  const key = process.env.MIREYE_API_KEY;
  if(!key) throw new Error('MIREYE_API_KEY not set in environment');
  const res = await fetch('https://api.mireye.com/v1/ask',{
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ lat: coords.lat, lng: coords.lng, question }),
    signal: AbortSignal.timeout(45000)
  });
  if(!res.ok) throw new Error(`Direct Mireye failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function callLocalAPI(coords){
  const res = await fetch('http://localhost:3000/api/ask',{
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat: coords.lat, lng: coords.lng, question }),
    signal: AbortSignal.timeout(45000)
  });
  if(!res.ok) throw new Error(`Local API failed: ${res.status} ${await res.text()}`);
  return res.json();
}

(async ()=>{
  for(const c of coordsList){
    console.log('\n===', c.lat, c.lng, '===');
    try{
      const [direct, local] = await Promise.all([callMireyeDirect(c), callLocalAPI(c)]);
      console.log('\n-- Mireye direct response --');
      console.log(JSON.stringify(direct, null, 2));
      console.log('\n-- Local /api/ask response --');
      console.log(JSON.stringify(local, null, 2));
      console.log('\n-- Comparison:');
      const directText = (direct.answer || direct.response || direct.text || '').toString().trim();
      const localText = (local.answer || local.mireye || '').toString().trim();
      console.log('Direct answer length:', directText.length, 'Local answer length:', localText.length);
      console.log('Exact match:', directText === localText);
    }catch(err){
      console.error('Error for', c, err.message || err);
    }
  }
})();
