document.getElementById("clearCookies").addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) return;

    const url = new URL(tab.url);
    const hostname = url.hostname; // e.g., www.cnn.com

    // Build candidate domains (e.g., www.cnn.com, .www.cnn.com, cnn.com, .cnn.com)
    const domainParts = hostname.split(".");
    const domainsToCheck = new Set();

    for (let i = 0; i <= domainParts.length - 2; i++) {
      const domain = domainParts.slice(i).join(".");
      domainsToCheck.add(domain);
      domainsToCheck.add("." + domain);
    }

    // Function to try deleting a cookie using both HTTP and HTTPS
    function tryRemoveCookie(cookie) {
      const baseDomain = cookie.domain.startsWith(".") ? cookie.domain.slice(1) : cookie.domain;
      const schemes = ["http", "https"];

      schemes.forEach((scheme) => {
        const cookieUrl = `${scheme}://${baseDomain}${cookie.path}`;
        chrome.cookies.remove({
          url: cookieUrl,
          name: cookie.name,
          storeId: cookie.storeId
        }, (details) => {
          if (chrome.runtime.lastError) {
            console.warn(`❌ ${cookie.name} @ ${cookieUrl}: ${chrome.runtime.lastError.message}`);
          } else if (details) {
            console.log(`✅ Deleted: ${cookie.name} @ ${cookieUrl}`);
          } else {
            console.warn(`⚠️ Not found: ${cookie.name} @ ${cookieUrl}`);
          }
        });
      });
    }

    // Query and attempt to remove cookies for each candidate domain
    domainsToCheck.forEach((domainToSearch) => {
      chrome.cookies.getAll({ domain: domainToSearch }, (cookies) => {
        if (cookies.length > 0) {
          console.log(`Found ${cookies.length} cookies for domain ${domainToSearch}`);
        }

        cookies.forEach((cookie) => {
          tryRemoveCookie(cookie);
        });
      });
    });

    setTimeout(() => {
      alert(`Cookie deletion requested for ${hostname}. Check console for details.`);
    }, 500);
  });
});

// Clear localStorage
document.getElementById("clearStorage").addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab?.id) return;

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        localStorage.clear();
        alert("localStorage cleared for " + location.origin);
        console.log("localStorage cleared");
      }
    });
  });
});