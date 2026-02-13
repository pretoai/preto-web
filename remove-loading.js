const fs = require('fs');
const path = require('path');

const files = [
  'src/pages/Dashboard.tsx',
  'src/pages/UsageExplorer.tsx',
  'src/pages/RecommendationsList.tsx',
  'src/pages/RequestLogs.tsx',
  'src/pages/Alerts.tsx',
  'src/pages/settings/SettingsGeneral.tsx',
];

files.forEach(filePath => {
  const fullPath = path.join(__dirname, filePath);
  if (!fs.existsSync(fullPath)) {
    console.log(`Skipping ${filePath} - file not found`);
    return;
  }
  
  let content = fs.readFileSync(fullPath, 'utf8');
  
  // Remove loading state declarations
  content = content.replace(/const \[loading, setLoading\] = useState\(true\);?\n?/g, '');
  content = content.replace(/const \[loading, setLoading\] = useState\(false\);?\n?/g, '');
  content = content.replace(/\[loading, setLoading\]/g, '');
  
  // Remove setLoading calls
  content = content.replace(/setLoading\(true\);?\n?/g, '');
  content = content.replace(/setLoading\(false\);?\n?/g, '');
  
  // Remove useEffect hooks that only fetch data
  content = content.replace(/useEffect\(\(\) => \{[\s\S]*?\}, \[.*?\]\);/g, '');
  
  // Remove Skeleton imports if not used elsewhere
  content = content.replace(/import.*?Skeleton.*?from.*?;?\n?/g, (match) => {
    // Keep if there are other skeleton usages
    if (content.includes('<Skeleton')) {
      return match;
    }
    return '';
  });
  
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log(`Processed ${filePath}`);
});

console.log('Done!');
