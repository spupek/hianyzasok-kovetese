# Trace Viewer Warm-up Script

This script helps resolve the issue where the Playwright trace viewer iframe doesn't load properly in the integrated VSCode browser.

## Problem

When running `npm run test:ui`, the trace viewer iframe sometimes fails to load because:

- The trace server starts before trace data is fully written
- The iframe's initial requests get 404 or connection errors
- The browser doesn't automatically retry successfully

## Solution

The `warm-trace-viewer.sh` script:

1. Extracts the trace server URL from the Playwright UI mode page
2. Pings the trace server to check if it's responding
3. Makes additional requests to "warm up" the server
4. Ensures the trace data is accessible before the iframe tries to load it

## Usage

### Option 1: Auto-discover (if Playwright is running)

```bash
./scripts/warm-trace-viewer.sh
```

### Option 2: Provide URL manually

```bash
./scripts/warm-trace-viewer.sh "http://localhost:9323/bc688e418946d84adf530d12bc3f9b8c/trace/uiMode.html?localServer=&traceViewer=42751%2Fadfb444049459945872c064c95c5e50f%2Ftrace%2F"
```

### Option 3: Use with npm script

Add to `package.json`:

```json
{
  "scripts": {
    "warm-trace": "./scripts/warm-trace-viewer.sh"
  }
}
```

Then run:

```bash
npm run warm-trace
```

## How It Works

1. **Parse the URL**: Extracts the `traceViewer` parameter from the UI mode URL
2. **Decode the parameter**: Converts URL-encoded characters (e.g., `%2F` → `/`)
3. **Extract port and path**: Separates the port number from the trace path
4. **Ping the server**: Makes requests to check if the trace server is responding
5. **Warm up**: Makes additional requests to ensure the server is ready
6. **Retry logic**: Automatically retries up to 10 times with 1-second delays

## Example Output

```
📋 UI Mode URL: http://localhost:9323/.../uiMode.html?traceViewer=42751%2F...
🔗 Trace viewer path: 42751/adfb444049459945872c064c95c5e50f/trace/
🌐 Trace server URL: http://localhost:42751/adfb444049459945872c064c95c5e50f/trace/

🏓 Pinging trace server...
⏳ Attempt 1/10: Status 404, retrying in 1s...
⏳ Attempt 2/10: Status 404, retrying in 1s...
✅ Trace server responded with status: 200

🔥 Warming up trace server with additional requests...
✅ Trace server warmed up!

📝 You can now refresh the trace viewer in your browser.
```

## Troubleshooting

If the trace view still does not load:

1. **Check playwright is opened using localhost and not 0.0.0.0**

If the script fails:

1. **Check if Playwright is running**:

   ```bash
   pgrep -f "playwright.*--ui"
   ```

2. **Check if the port is listening**:

   ```bash
   netstat -lntp | grep <PORT>
   ```

3. **Manually test the trace server**:

   ```bash
   curl -v http://localhost:<PORT>/<TRACE_PATH>
   ```

4. **Check browser console** for any CORS or connection errors

## Notes

- The script is idempotent - you can run it multiple times safely
- It doesn't modify any files or restart any processes
- It only makes HTTP requests to warm up the trace server
- The script works with both local and remote Playwright instances
