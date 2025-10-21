#!/bin/bash

# Verification script for Windsurf Analytics Collector
# Checks that all components are properly set up

echo "=================================================="
echo "  Windsurf Analytics Collector - Verification"
echo "=================================================="
echo ""

ERRORS=0

# Check Node.js version
echo "1. Checking Node.js version..."
NODE_VERSION=$(node -v)
if [[ $NODE_VERSION == v24* ]] || [[ $NODE_VERSION == v2[5-9]* ]]; then
  echo "   ✓ Node.js $NODE_VERSION (>= 24.0.0)"
else
  echo "   ✗ Node.js $NODE_VERSION (need >= 24.0.0)"
  ERRORS=$((ERRORS+1))
fi

# Check dependencies installed
echo "2. Checking dependencies..."
if [ -d "node_modules" ]; then
  echo "   ✓ node_modules exists"
else
  echo "   ✗ node_modules missing - run: npm install"
  ERRORS=$((ERRORS+1))
fi

# Check .env file
echo "3. Checking .env configuration..."
if [ -f ".env" ]; then
  echo "   ✓ .env file exists"
  
  # Check required variables
  if grep -q "WINDSURF_SERVICE_KEY=" .env; then
    echo "   ✓ WINDSURF_SERVICE_KEY configured"
  else
    echo "   ✗ WINDSURF_SERVICE_KEY missing"
    ERRORS=$((ERRORS+1))
  fi
  
  if grep -q "INFLUXDB_URL=" .env; then
    echo "   ✓ INFLUXDB_URL configured"
  else
    echo "   ✗ INFLUXDB_URL missing"
    ERRORS=$((ERRORS+1))
  fi
  
  if grep -q "INFLUXDB_TOKEN=" .env; then
    echo "   ✓ INFLUXDB_TOKEN configured"
  else
    echo "   ✗ INFLUXDB_TOKEN missing"
    ERRORS=$((ERRORS+1))
  fi
else
  echo "   ✗ .env file missing - copy from .env.example"
  ERRORS=$((ERRORS+1))
fi

# Check TypeScript compilation
echo "4. Checking TypeScript compilation..."
if [ -d "dist" ]; then
  echo "   ✓ dist/ directory exists"
  
  if [ -f "dist/index.js" ]; then
    echo "   ✓ dist/index.js exists"
  else
    echo "   ✗ dist/index.js missing - run: npm run build"
    ERRORS=$((ERRORS+1))
  fi
else
  echo "   ✗ dist/ directory missing - run: npm run build"
  ERRORS=$((ERRORS+1))
fi

# Check source files
echo "5. Checking source files..."
REQUIRED_FILES=(
  "src/index.ts"
  "src/api/windsurf-client.ts"
  "src/storage/influx-client.ts"
  "src/collectors/user-collector.ts"
  "src/collectors/autocomplete-collector.ts"
  "src/collectors/chat-collector.ts"
  "src/collectors/command-collector.ts"
  "src/collectors/cascade-collector.ts"
  "src/alerts/inactivity-detector.ts"
  "src/utils/logger.ts"
  "src/utils/date-utils.ts"
  "src/utils/config-loader.ts"
)

ALL_EXIST=true
for file in "${REQUIRED_FILES[@]}"; do
  if [ -f "$file" ]; then
    :  # File exists, do nothing
  else
    echo "   ✗ Missing: $file"
    ALL_EXIST=false
    ERRORS=$((ERRORS+1))
  fi
done

if [ "$ALL_EXIST" = true ]; then
  echo "   ✓ All source files present (${#REQUIRED_FILES[@]} files)"
fi

# Check documentation
echo "6. Checking documentation..."
DOC_FILES=(
  "README.md"
  "COLLECTOR_GUIDE.md"
  "QUICKSTART.md"
  "PROJECT_SUMMARY.md"
)

for file in "${DOC_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "   ✓ $file"
  else
    echo "   ✗ Missing: $file"
    ERRORS=$((ERRORS+1))
  fi
done

# Count lines of code
echo "7. Counting lines of code..."
if command -v wc &> /dev/null; then
  LINES=$(find src -name "*.ts" -exec wc -l {} + | tail -1 | awk '{print $1}')
  echo "   ✓ Total TypeScript: $LINES lines"
else
  echo "   - wc not available, skipping line count"
fi

# Test build
echo "8. Testing TypeScript compilation..."
if npm run build &> /tmp/build.log; then
  echo "   ✓ TypeScript compiles without errors"
else
  echo "   ✗ TypeScript compilation failed"
  cat /tmp/build.log
  ERRORS=$((ERRORS+1))
fi

echo ""
echo "=================================================="
if [ $ERRORS -eq 0 ]; then
  echo "  ✓ All checks passed!"
  echo "  Status: READY FOR PRODUCTION"
  echo ""
  echo "  Next steps:"
  echo "  1. Configure .env with InfluxDB credentials"
  echo "  2. Run: npm run dev collect -- --last-3-hours"
  echo "  3. Check InfluxDB for collected data"
else
  echo "  ✗ $ERRORS check(s) failed"
  echo "  Status: NEEDS ATTENTION"
  echo ""
  echo "  Fix the issues above and run this script again"
fi
echo "=================================================="
