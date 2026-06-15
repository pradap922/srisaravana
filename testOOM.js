const axios = require('axios');
const crypto = require('crypto');

async function test() {
  const largeBase64 = crypto.randomBytes(5 * 1024 * 1024).toString('base64'); // 5MB
  
  const payload = {
    name: 'Test OOM',
    slug: 'test-oom',
    sku: 'SKU-OOM-1',
    description: 'Testing if xss-clean crashes',
    category: 'Test',
    subCategory: 'Test',
    stock: 100,
    price: 1200,
    images: [largeBase64],
    thumbnail: '',
    safetyInstructions: 'Test',
    lowSmokeLabel: true,
    soundLevel: 'Test',
    isFeatured: false,
    effects: ['Test']
  };

  try {
    // Note: We need auth token. Let's just bypass auth for the test or create one.
    // Or we can just send it to a public endpoint that accepts POST and uses body-parser + xss-clean!
    // /api/v1/auth/customer/login with a large payload!
    const res = await axios.post('http://localhost:5000/api/v1/auth/customer/login', {
      email: 'admin@saravanavel-crackers.com',
      password: 'admin',
      largeString: largeBase64
    });
    console.log('Success', res.status);
  } catch (err) {
    console.log('Error', err.message);
  }
}
test();
