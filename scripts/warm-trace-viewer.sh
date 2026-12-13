#!/usr/bin/env bash
# warm-trace-viewer.sh
# Warms up the Playwright trace viewer by extracting the trace server URL
# from the UI mode page and making requests to it until it responds.
#
# Usage:
#   ./scripts/warm-trace-viewer.sh [UI_MODE_URL]
#
# If UI_MODE_URL is not provided, it will try to discover it from
# the running Playwright process or prompt for it.

set -euo pipefail

UI_MODE_URL="${1:-}"

# If no URL provided, try to find it from running playwright processes
if [ -z "$UI_MODE_URL" ]; then
  echo "🔍 Searching for Playwright UI mode process..."
  
  # Look for playwright test --ui process
  PW_PID=$(pgrep -f "playwright.*--ui" | head -1 || true)
  
  if [ -n "$PW_PID" ]; then
    echo "✅ Found Playwright process: $PW_PID"
    # Try to extract the URL from process arguments or environment
    # This is a best-effort approach
    UI_MODE_URL=$(ps aux | grep "$PW_PID" | grep -oE 'http://localhost:[0-9]+/[^[:space:]]+' | head -1 || true)
  fi
  
  if [ -z "$UI_MODE_URL" ]; then
    echo "❌ Could not auto-discover UI mode URL."
    echo ""
    echo "Please provide the URL manually. Examples:"
    echo "  http://localhost:9323/bc688e418946d84adf530d12bc3f9b8c/trace/uiMode.html?localServer=&traceViewer=42751%2Fadfb444049459945872c064c95c5e50f%2Ftrace%2F"
    echo ""
    read -p "Enter UI mode URL: " UI_MODE_URL
  fi
fi

if [ -z "$UI_MODE_URL" ]; then
  echo "❌ No URL provided. Exiting."
  exit 1
fi

echo "📋 UI Mode URL: $UI_MODE_URL"
echo ""

# Extract the traceViewer parameter from the URL
# Format: traceViewer=PORT%2FPATH%2Ftrace%2F
TRACE_VIEWER_PARAM=$(echo "$UI_MODE_URL" | grep -oE 'traceViewer=[^&]+' | head -1 | sed 's/traceViewer=//')

if [ -z "$TRACE_VIEWER_PARAM" ]; then
  echo "❌ Could not extract traceViewer parameter from URL."
  exit 1
fi

# URL decode the parameter
TRACE_VIEWER_DECODED=$(echo "$TRACE_VIEWER_PARAM" | sed 's/%2F/\//g' | sed 's/%3A/:/g')

echo "🔗 Trace viewer path: $TRACE_VIEWER_DECODED"
echo ""

# Parse port and path from the decoded value
# Format: PORT/PATH/trace/
PORT=$(echo "$TRACE_VIEWER_DECODED" | cut -d'/' -f1)
TRACE_PATH=$(echo "$TRACE_VIEWER_DECODED" | cut -d'/' -f2-)

if [ -z "$PORT" ] || [ -z "$TRACE_PATH" ]; then
  echo "❌ Could not parse port and path from trace viewer parameter."
  exit 1
fi

TRACE_SERVER_URL="http://localhost:${PORT}/${TRACE_PATH}"

echo "🌐 Trace server URL: $TRACE_SERVER_URL"
echo ""

# Function to check if trace server is responding
check_trace_server() {
  local url="$1"
  local status
  status=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null || echo "000")
  echo "$status"
}

# Try to ping the trace server
echo "🏓 Pinging trace server..."
MAX_RETRIES=10
RETRY_DELAY=1

for i in $(seq 1 $MAX_RETRIES); do
  STATUS=$(check_trace_server "$TRACE_SERVER_URL")
  
  if [ "$STATUS" = "200" ] || [ "$STATUS" = "404" ]; then
    echo "✅ Trace server responded with status: $STATUS"
    echo ""
    echo "🔥 Warming up trace server with additional requests..."
    
    # Make a few requests to warm up the server
    for j in $(seq 1 3); do
      curl -s -o /dev/null "$TRACE_SERVER_URL" &
    done
    
    wait
    
    echo "✅ Trace server warmed up!"
    echo ""
    echo "📝 You can now refresh the trace viewer in your browser."
    exit 0
  fi
  
  echo "⏳ Attempt $i/$MAX_RETRIES: Status $STATUS, retrying in ${RETRY_DELAY}s..."
  sleep "$RETRY_DELAY"
done

echo ""
echo "❌ Trace server did not respond after $MAX_RETRIES attempts."
echo "   Last status: $STATUS"
echo ""
echo "💡 Troubleshooting:"
echo "   - Ensure Playwright UI mode is running"
echo "   - Check if port $PORT is listening: netstat -lntp | grep $PORT"
echo "   - Verify the trace path is correct: $TRACE_PATH"
exit 1