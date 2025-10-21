#!/usr/bin/env ts-node
/**
 * Windsurf API Test - Try Authorization Header Approach
 * Some APIs require the service key in headers instead of body
 */

import axios from 'axios';

const API_URL = 'https://server.codeium.com';
const SERVICE_KEY = 'xxx=';

function maskKey(key: string): string {
  return key.substring(0, 8) + '...';
}

async function testWithHeaders() {
  console.log('🔍 Testing with Authorization Header\n');

  const tests = [
    {
      name: 'UserPageAnalytics - Auth Header (Bearer)',
      endpoint: '/api/v1/UserPageAnalytics',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: {}
    },
    {
      name: 'UserPageAnalytics - Auth Header (X-Service-Key)',
      endpoint: '/api/v1/UserPageAnalytics',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': SERVICE_KEY
      },
      body: {}
    },
    {
      name: 'UserPageAnalytics - Auth Header (X-API-Key)',
      endpoint: '/api/v1/UserPageAnalytics',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': SERVICE_KEY
      },
      body: {}
    },
    {
      name: 'Analytics - Auth Header + Body',
      endpoint: '/api/v1/Analytics',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: {
        query_requests: [
          { data_source: 'QUERY_DATA_SOURCE_USER_DATA' }
        ]
      }
    },
    {
      name: 'Analytics - Only service_key in body (verify baseline)',
      endpoint: '/api/v1/Analytics',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        service_key: SERVICE_KEY,
        query_requests: [
          { data_source: 'QUERY_DATA_SOURCE_USER_DATA' }
        ]
      }
    }
  ];

  for (const test of tests) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`TEST: ${test.name}`);
    console.log(`${'='.repeat(80)}`);
    console.log(`Endpoint: ${test.endpoint}`);

    const maskedHeaders: any = { ...test.headers };
    Object.keys(maskedHeaders).forEach(key => {
      if (key.toLowerCase().includes('auth') || key.toLowerCase().includes('key')) {
        maskedHeaders[key] = maskKey(maskedHeaders[key]);
      }
    });
    console.log('Headers:', JSON.stringify(maskedHeaders, null, 2));
    console.log('Body:', JSON.stringify(test.body, null, 2));

    try {
      const response = await axios.post(
        `${API_URL}${test.endpoint}`,
        test.body,
        { headers: test.headers, timeout: 30000 }
      );

      console.log(`\n✅ SUCCESS - Status: ${response.status}`);
      console.log('Response:', JSON.stringify(response.data, null, 2));
    } catch (error: any) {
      console.log(`\n❌ FAILED`);
      if (error.response) {
        console.log(`Status: ${error.response.status}`);
        console.log(`Data:`, JSON.stringify(error.response.data, null, 2));
      } else {
        console.log(`Error: ${error.message}`);
      }
    }
  }
}

testWithHeaders().catch(console.error);
