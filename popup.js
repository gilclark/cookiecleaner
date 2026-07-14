document.getElementById("clearCookies").addEventListener("click", async () => {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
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
    async function tryRemoveCookie(cookie) {
      const baseDomain = cookie.domain.startsWith(".") ? cookie.domain.slice(1) : cookie.domain;
      const schemes = ["http", "https"];

      const removePromises = schemes.map(async (scheme) => {
        const cookieUrl = `${scheme}://${baseDomain}${cookie.path}`;
        try {
          const details = await chrome.cookies.remove({
            url: cookieUrl,
            name: cookie.name,
            storeId: cookie.storeId
          });
          if (details) {
            console.log(`✅ Deleted: ${cookie.name} @ ${cookieUrl}`);
          } else {
            console.warn(`⚠️ Not found: ${cookie.name} @ ${cookieUrl}`);
          }
        } catch (error) {
          console.warn(`❌ ${cookie.name} @ ${cookieUrl}: ${error.message}`);
        }
      });

      await Promise.all(removePromises);
    }

    // Query and attempt to remove cookies for each candidate domain
    const fetchPromises = Array.from(domainsToCheck).map(async (domainToSearch) => {
      try {
        const cookies = await chrome.cookies.getAll({ domain: domainToSearch });
        if (cookies.length > 0) {
          console.log(`Found ${cookies.length} cookies for domain ${domainToSearch}`);
        }
        const removePromises = cookies.map((cookie) => tryRemoveCookie(cookie));
        await Promise.all(removePromises);
      } catch (error) {
        console.warn(`Could not get cookies for ${domainToSearch}: ${error.message}`);
      }
    });

    await Promise.all(fetchPromises);

    alert(`Cookie deletion requested for ${hostname}. Check console for details.`);
    chrome.tabs.reload(tab.id);
  } catch (error) {
    console.error("Error clearing cookies:", error);
    alert("Could not clear cookies: " + error.message);
  }
});

// Clear localStorage and sessionStorage
document.getElementById("clearStorage").addEventListener("click", async () => {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab?.id) return;

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        localStorage.clear();
        sessionStorage.clear();
        alert("localStorage and sessionStorage cleared for " + location.origin);
        location.reload();
      }
    });
  } catch (error) {
    console.error("Failed to clear storage:", error);
    alert("Cannot clear storage on this page: " + error.message);
  }
});