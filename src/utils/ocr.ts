interface OCRResult {
  productName: string;
  merchant: string;
  amount: number;
  quantity: number;
  category: string;
  paymentMethod: string;
  notes: string;
}

export const processReceiptOCR = async (imageUri: string, apiKey: string | null): Promise<OCRResult> => {
  // If no OpenAI key is set, run simulated OCR engine
  if (!apiKey || apiKey.trim() === '' || apiKey === 'YOUR_API_KEY') {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Smart mock OCR based on random typical receipts
        const mocks = [
          {
            productName: 'Caramel Macchiato',
            merchant: 'Starbucks Coffee',
            amount: 5.75,
            quantity: 1,
            category: 'Food & Drinks',
            paymentMethod: 'Card',
            notes: 'OCR: Extracted Starbucks Coffee receipt.',
          },
          {
            productName: 'Organic Milk & Bread',
            merchant: 'Whole Foods Market',
            amount: 12.40,
            quantity: 2,
            category: 'Groceries',
            paymentMethod: 'Cash',
            notes: 'OCR: Extracted Whole Foods Market receipt.',
          },
          {
            productName: 'Unleaded Fuel Refuel',
            merchant: 'Shell Gas Station',
            amount: 45.00,
            quantity: 1,
            category: 'Fuel',
            paymentMethod: 'Card',
            notes: 'OCR: Extracted Shell Gas Station receipt.',
          },
          {
            productName: 'Wireless Mouse',
            merchant: 'Best Buy',
            amount: 29.99,
            quantity: 1,
            category: 'Electronics',
            paymentMethod: 'Mobile Payment',
            notes: 'OCR: Extracted Best Buy receipt.',
          },
        ];
        
        const randomMock = mocks[Math.floor(Math.random() * mocks.length)];
        resolve(randomMock);
      }, 2000); // Simulate network latency
    });
  }

  try {
    // Read local file and convert to base64
    const response = await fetch(imageUri);
    const blob = await response.blob();
    
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // Strip the data URL prefix (e.g. "data:image/jpeg;base64,")
        const base64 = result.substring(result.indexOf(',') + 1);
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    // OpenAI Chat Completions API with Vision
    const ocrResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are an expert receipt OCR system. Analyze this receipt image and extract details. Return EXACTLY a JSON object matching this structure (do not wrap in markdown or backticks):
                {
                  "productName": "Main item bought or brief summary of products",
                  "merchant": "Store or merchant name",
                  "amount": 12.34, // float representing unit price
                  "quantity": 1, // integer
                  "category": "One of: Food & Drinks, Groceries, Transportation, Fuel, Shopping, Entertainment, Health, Education, Travel, Utilities, Rent, Insurance, Subscription, Pets, Gifts, Electronics, Other",
                  "paymentMethod": "One of: Card, Cash, Mobile Payment, Bank Transfer, Other",
                  "notes": "Brief notes extracted from receipt, e.g. tax, date, location"
                }`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Data}`
                }
              }
            ]
          }
        ],
        max_tokens: 300,
        response_format: { type: "json_object" }
      }),
    });

    if (!ocrResponse.ok) {
      const errText = await ocrResponse.text();
      throw new Error(`OpenAI API error: ${ocrResponse.status} - ${errText}`);
    }

    const data = await ocrResponse.json();
    const resultString = data.choices[0].message.content;
    const parsed: OCRResult = JSON.parse(resultString);
    
    // Ensure all numeric types are validated
    return {
      productName: parsed.productName || 'Receipt Expense',
      merchant: parsed.merchant || 'Unknown Merchant',
      amount: Number(parsed.amount) || 0.00,
      quantity: Number(parsed.quantity) || 1,
      category: parsed.category || 'Other',
      paymentMethod: parsed.paymentMethod || 'Card',
      notes: parsed.notes || 'Extracted via OpenAI Vision.',
    };
  } catch (error: any) {
    console.error('OCR Processing failed:', error);
    throw new Error(`OCR extraction failed: ${error.message}`);
  }
};
