#!/usr/bin/env ts-node
/**
 * Windsurf API Diagnostic Test Script
 * Tests all 3 endpoints with minimal payloads to diagnose 500 errors
 */

import axios from 'axios';

const API_URL = 'https://server.codeium.com';
const SERVICE_KEY = 'xxx=';

// Mask service key in logs
function maskKey(key: string): string {
  return key.substring(0, 8) + '...';
}

// Test helper function
async function testEndpoint(
  name: string,
  endpoint: string,
  payload: any,
  testNumber: number
): Promise<void> {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`TEST ${testNumber}: ${name}`);
  console.log(`${'='.repeat(80)}`);
  console.log(`Endpoint: ${endpoint}`);
  console.log(`Payload (service_key masked):`);
  const maskedPayload = { ...payload };
  if (maskedPayload.service_key) {
    maskedPayload.service_key = maskKey(maskedPayload.service_key);
  }
  console.log(JSON.stringify(maskedPayload, null, 2));

  try {
    const response = await axios.post(`${API_URL}${endpoint}`, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log(`\n✅ SUCCESS - Status: ${response.status}`);
    console.log(`Response Headers:`);
    console.log(JSON.stringify(response.headers, null, 2));
    console.log(`\nResponse Data:`);
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.log(`\n❌ FAILED`);

    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Status Text: ${error.response.statusText}`);
      console.log(`\nResponse Headers:`);
      console.log(JSON.stringify(error.response.headers, null, 2));
      console.log(`\nResponse Data:`);
      console.log(JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      console.log(`No response received`);
      console.log(`Error message: ${error.message}`);
    } else {
      console.log(`Request setup error: ${error.message}`);
    }
  }
}

async function runTests() {
  console.log('🔍 Windsurf API Diagnostic Tests');
  console.log(`API Base URL: ${API_URL}`);
  console.log(`Service Key: ${maskKey(SERVICE_KEY)}`);
  console.log(`Timestamp: ${new Date().toISOString()}\n`);

  // Calculate time range (last 3 hours)
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - 3 * 60 * 60 * 1000);
  const startTimestamp = startDate.toISOString();
  const endTimestamp = endDate.toISOString();

  console.log(`Time Range: ${startTimestamp} to ${endTimestamp}\n`);

  // Test 1: UserPageAnalytics - Minimal
  await testEndpoint(
    'UserPageAnalytics - Minimal (no dates)',
    '/api/v1/UserPageAnalytics',
    {
      service_key: SERVICE_KEY
    },
    1
  );

  // Test 2: UserPageAnalytics - With dates
  await testEndpoint(
    'UserPageAnalytics - With date range',
    '/api/v1/UserPageAnalytics',
    {
      service_key: SERVICE_KEY,
      start_timestamp: startTimestamp,
      end_timestamp: endTimestamp
    },
    2
  );

  // Test 3: Analytics - USER_DATA minimal
  await testEndpoint(
    'Analytics - USER_DATA (minimal)',
    '/api/v1/Analytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        {
          data_source: 'QUERY_DATA_SOURCE_USER_DATA'
        }
      ]
    },
    3
  );

  // Test 4: Analytics - USER_DATA with dates
  await testEndpoint(
    'Analytics - USER_DATA (with dates)',
    '/api/v1/Analytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        {
          data_source: 'QUERY_DATA_SOURCE_USER_DATA',
          start_timestamp: startTimestamp,
          end_timestamp: endTimestamp
        }
      ]
    },
    4
  );

  // Test 5: Analytics - CHAT_DATA
  await testEndpoint(
    'Analytics - CHAT_DATA',
    '/api/v1/Analytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        {
          data_source: 'QUERY_DATA_SOURCE_CHAT_DATA',
          start_timestamp: startTimestamp,
          end_timestamp: endTimestamp
        }
      ]
    },
    5
  );

  // Test 6: Analytics - COMMAND_DATA
  await testEndpoint(
    'Analytics - COMMAND_DATA',
    '/api/v1/Analytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        {
          data_source: 'QUERY_DATA_SOURCE_COMMAND_DATA',
          start_timestamp: startTimestamp,
          end_timestamp: endTimestamp
        }
      ]
    },
    6
  );

  // Test 7: CascadeAnalytics - Minimal
  await testEndpoint(
    'CascadeAnalytics - Minimal (no dates)',
    '/api/v1/CascadeAnalytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        { data_source: 'cascade_lines' }
      ]
    },
    7
  );

  // Test 8: CascadeAnalytics - With dates
  await testEndpoint(
    'CascadeAnalytics - With date range',
    '/api/v1/CascadeAnalytics',
    {
      service_key: SERVICE_KEY,
      query_requests: [
        { data_source: 'cascade_lines' },
        { data_source: 'cascade_runs' },
        { data_source: 'cascade_tool_usage' }
      ],
      start_timestamp: startTimestamp,
      end_timestamp: endTimestamp
    },
    8
  );

  // Test 9: Try alternative timestamp formats (without Z)
  await testEndpoint(
    'UserPageAnalytics - Alternative timestamp format',
    '/api/v1/UserPageAnalytics',
    {
      service_key: SERVICE_KEY,
      start_timestamp: startDate.toISOString().replace('Z', '+00:00'),
      end_timestamp: endDate.toISOString().replace('Z', '+00:00')
    },
    9
  );

  // Test 10: Try with empty query_requests array
  await testEndpoint(
    'Analytics - Empty query_requests',
    '/api/v1/Analytics',
    {
      service_key: SERVICE_KEY,
      query_requests: []
    },
    10
  );

  console.log(`\n${'='.repeat(80)}`);
  console.log('Tests Complete!');
  console.log(`${'='.repeat(80)}\n`);
}

// Run tests
runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
