const masterPasswordInput = document.getElementById("master-password");
const authBtn = document.getElementById("auth-btn");
const urlInput = document.getElementById("url");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const copyBtn = document.getElementById("copy");
const saveBtn = document.getElementById("save");
const deleteBtn = document.getElementById("delete");
const logoutBtn = document.getElementById("logout");
const authDiv = document.getElementById("auth");
const managerDiv = document.getElementById("manager");
const authTitle = document.getElementById("auth-title");
const deleteAllBtn = document.getElementById("delete-all-btn");

let masterPassword = "";

chrome.storage.local.get("masterHash", async (res) => {
  if (!res.masterHash) {
    authTitle.textContent = "Register";
  } else {
    authTitle.textContent = "Login";
  }
});

authBtn.onclick = async () => {
  const input = masterPasswordInput.value;
  if (!input) return;
  const hash = sjcl.codec.hex.fromBits(sjcl.hash.sha256.hash(input));

  chrome.storage.local.get("masterHash", (res) => {
    if (!res.masterHash) {
      chrome.storage.local.set({ masterHash: hash }, () => {
        loginSuccess(input);
      });
    } else if (res.masterHash === hash) {
      loginSuccess(input);
    } else {
      showMessageBox("Incorrect master password.");
    }
  });
};

deleteAllBtn.onclick = async () => {
  const input = masterPasswordInput.value;
  if (!input) {
    showMessageBox("Please enter the master password to confirm.");
    return;
  }
  const hash = sjcl.codec.hex.fromBits(sjcl.hash.sha256.hash(input));

  chrome.storage.local.get("masterHash", (res) => {
    if (res.masterHash === hash) {
      showConfirmBox("Are you sure you want to delete ALL data? This action cannot be undone.", () => {
        chrome.storage.local.clear(() => {
          showMessageBox("All data has been deleted.");
          location.reload();
        });
      });
    } else {
      showMessageBox("Incorrect master password.");
    }
  });
};

function loginSuccess(pass) {
  masterPassword = pass;
  authDiv.style.display = "none";
  managerDiv.style.display = "block";
  masterPasswordInput.value = "";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = new URL(tabs[0].url);
    const domain = url.hostname;
    urlInput.value = domain;
    loadEntry(domain);
  });
}

function loadEntry(domain) {
  chrome.storage.local.get(domain, (res) => {
    if (!res[domain]) {
      emailInput.value = "";
      passwordInput.value = "";
    } else {
      try {
        const data = JSON.parse(sjcl.decrypt(masterPassword, res[domain]));
        emailInput.value = data.email;
        passwordInput.value = data.password;
      } catch (e) {
        showMessageBox("Decryption failed. Data might be corrupted or master password is wrong.");
      }
    }
  });
}

copyBtn.onclick = () => {
  passwordInput.select();
  document.execCommand('copy');
  showMessageBox("Password copied to clipboard!");
};

saveBtn.onclick = () => {
  const domain = urlInput.value;
  const data = {
    email: emailInput.value,
    password: passwordInput.value
  };
  const encrypted = sjcl.encrypt(masterPassword, JSON.stringify(data));
  chrome.storage.local.set({ [domain]: encrypted });
};

deleteBtn.onclick = () => {
  const domain = urlInput.value;
  chrome.storage.local.remove(domain, () => {
    emailInput.value = "";
    passwordInput.value = "";
  });
};

logoutBtn.onclick = () => {
  location.reload();
};

function showMessageBox(message) {
  const messageBox = document.createElement('div');
  messageBox.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background-color: #333;
    color: #eee;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    z-index: 1000;
    text-align: center;
    max-width: 80%;
    font-size: 14px;
  `;
  messageBox.textContent = message;
  document.body.appendChild(messageBox);

  setTimeout(() => {
    messageBox.remove();
  }, 3000);
}

function showConfirmBox(message, onConfirm) {
  const confirmBox = document.createElement('div');
  confirmBox.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background-color: #333;
    color: #eee;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    z-index: 1000;
    text-align: center;
    max-width: 80%;
    font-size: 14px;
  `;
  confirmBox.innerHTML = `
    <p>${message}</p>
    <button id="confirm-yes" style="margin: 10px; padding: 8px 15px; background-color: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer;">Yes</button>
    <button id="confirm-no" style="margin: 10px; padding: 8px 15px; background-color: #f44336; color: white; border: none; border-radius: 5px; cursor: pointer;">No</button>
  `;
  document.body.appendChild(confirmBox);

  document.getElementById('confirm-yes').onclick = () => {
    onConfirm();
    confirmBox.remove();
  };
  document.getElementById('confirm-no').onclick = () => {
    confirmBox.remove();
  };
}
