//backround.js

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["geminiKey"], (result) => {
    if (!result.geminiApiKey) {
      chrome.tabs.create({
        url: "options.html",
      });
    }
  });
});
