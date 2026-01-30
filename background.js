// background.js

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    handleTranslate(request.text, sendResponse);
    return true; // Keep message channel open for async response
  }
});

async function handleTranslate(text, sendResponse) {
  try {
    const settings = await chrome.storage.sync.get(['source', 'openaiKey']);
    const source = settings.source || 'google';

    if (source === 'google') {
      const translation = await translateWithGoogle(text);
      sendResponse({ success: true, data: translation });
    } else if (source === 'openai') {
      if (!settings.openaiKey) {
        sendResponse({ success: false, error: 'OpenAI API Key is missing. Please set it in options.' });
        return;
      }
      const translation = await translateWithOpenAI(text, settings.openaiKey);
      sendResponse({ success: true, data: translation });
    } else {
      sendResponse({ success: false, error: 'Unknown translation source.' });
    }
  } catch (error) {
    console.error('Translation error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function translateWithGoogle(text) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google Translate API request failed: ${response.statusText}`);
  }

  const data = await response.json();
  // Response format: [[["Translated Text","Original Text",...], ...], ...]

  if (data && data[0]) {
    // Combine all segments
    return data[0].map(segment => segment[0]).join('');
  } else {
    throw new Error('Invalid response from Google Translate.');
  }
}

async function translateWithOpenAI(text, apiKey) {
  const url = 'https://api.openai.com/v1/chat/completions';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a helpful translator. Translate the following English text to Vietnamese. Only provide the translation, no extra text.' },
        { role: 'user', content: text }
      ]
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'OpenAI API request failed.');
  }

  if (data.choices && data.choices.length > 0) {
     return data.choices[0].message.content.trim();
  } else {
     throw new Error('No translation returned from OpenAI.');
  }
}
