#!/bin/bash
set -e

echo "ShopSavvy GitHub Action Tests"
echo "=============================="

if [ "$1" = "--integration" ]; then
  if [ -z "$SHOPSAVVY_API_KEY" ]; then
    echo "Set SHOPSAVVY_API_KEY env var to run integration tests"
    echo "  Get a key at https://shopsavvy.com/data"
    exit 1
  fi
  echo "Running integration tests (live API)..."
  echo ""
  echo "Note: GitHub Action integration tests require the Actions runtime."
  echo "Test the underlying SDK calls instead:"
  echo ""

  echo "Testing API connectivity..."
  RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $SHOPSAVVY_API_KEY" \
    -H "User-Agent: ShopSavvy-GitHubAction-Test/1.0" \
    "https://api.shopsavvy.com/v1/usage")
  if [ "$RESPONSE" = "200" ]; then
    echo "  API key valid"
  else
    echo "  API returned HTTP $RESPONSE"
    exit 1
  fi

  echo ""
  echo "All integration tests passed"
else
  echo "Running structural checks..."
  echo ""

  echo "Checking required files..."
  REQUIRED="action.yml src/index.ts package.json README.md"
  MISSING=0
  for f in $REQUIRED; do
    if [ ! -f "$f" ]; then
      echo "  Missing: $f"
      MISSING=$((MISSING + 1))
    fi
  done
  if [ $MISSING -eq 0 ]; then
    echo "  All required files present ($(echo $REQUIRED | wc -w | tr -d ' ') files)"
  else
    echo "  $MISSING required files missing"
    exit 1
  fi

  echo "Checking action.yml structure..."
  if grep -q "name:" action.yml && grep -q "inputs:" action.yml && grep -q "outputs:" action.yml && grep -q "runs:" action.yml; then
    echo "  action.yml structure valid"
  else
    echo "  action.yml missing required fields"
    exit 1
  fi

  echo "Checking TypeScript syntax..."
  if command -v bun &> /dev/null; then
    if bun build --no-bundle src/index.ts --outfile /tmp/ga-shopsavvy-check.js > /dev/null 2>&1; then
      echo "  TypeScript syntax OK"
    else
      echo "  TypeScript syntax error"
      exit 1
    fi
    rm -f /tmp/ga-shopsavvy-check.js
  else
    echo "  bun not installed -- skipping syntax check"
  fi

  echo "Checking dist/index.js exists..."
  if [ -f "dist/index.js" ]; then
    echo "  dist/index.js present"
  else
    echo "  dist/index.js missing (run: bun run build)"
    # Not a failure — it's built separately
  fi

  echo ""
  echo "All unit checks passed"
fi
