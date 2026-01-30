// background.js

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "open-pdf-viewer",
    title: "Open PDF Translator",
    contexts: ["action"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "open-pdf-viewer") {
    chrome.tabs.create({ url: 'pdf_viewer.html' });
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    handleTranslate(request.text, sendResponse);
    return true; // Keep message channel open for async response
  }
});

async function handleTranslate(text, sendResponse) {
  try {
    const settings = await chrome.storage.sync.get(['source', 'openaiKey', 'geminiKey']);
    const source = settings.source || 'google';

    let translation;

    if (source === 'google') {
      translation = await translateWithGoogle(text);
    } else if (source === 'openai') {
      if (!settings.openaiKey) {
        sendResponse({ success: false, error: 'OpenAI API Key is missing. Please set it in options.' });
        return;
      }
      translation = await translateWithOpenAI(text, settings.openaiKey);
    } else if (source === 'gemini') {
       if (!settings.geminiKey) {
        sendResponse({ success: false, error: 'Gemini API Key is missing. Please set it in options.' });
        return;
      }
      translation = await translateWithGemini(text, settings.geminiKey);
    } else {
      sendResponse({ success: false, error: 'Unknown translation source.' });
      return;
    }

    // Check for single word to fetch IPA
    let ipa = null;
    const trimmedText = text.trim();
    if (trimmedText.split(/\s+/).length === 1 && /^[a-zA-Z]+$/.test(trimmedText)) {
        ipa = await getIPA(trimmedText);
    }

    sendResponse({ success: true, data: translation, ipa: ipa });

  } catch (error) {
    console.error('Translation error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function getIPA(word) {
  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data[0]) {
        // Prefer phonetic property if it exists directly
        if (data[0].phonetic) return data[0].phonetic;

        // Otherwise look in phonetics array
        if (data[0].phonetics) {
             const phonetic = data[0].phonetics.find(p => p.text);
             return phonetic ? phonetic.text : null;
        }
    }
  } catch (e) {
    console.warn('IPA fetch failed', e);
  }
  return null;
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

async function translateWithGemini(text, apiKey) {
  // Using Gemini 1.5 Flash model
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `Translate the following English text to Vietnamese. Only provide the translation, no extra text.\n\n${text}`
        }]
      }]
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'Gemini API request failed.');
  }

  if (data.candidates && data.candidates.length > 0 && data.candidates[0].content && data.candidates[0].content.parts.length > 0) {
    return data.candidates[0].content.parts[0].text.trim();
  } else {
    throw new Error('No translation returned from Gemini.');
  }
}
