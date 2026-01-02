//content.js
if (!document.getElementById("leetcode-helper-btn")) {
  // Floating button
  const button = document.createElement("button");
  button.innerText = "LeetPilot";
  button.id = "leetcode-helper-btn";
  document.body.appendChild(button);

  // Chat box
  const chatBox = document.createElement("div");
  chatBox.id = "leetcode-helper-chat";
  chatBox.innerHTML = `
    <div class="chat-header">
      LeetPilot:  Smart Guide to LeetCode problems!
      <span id="chat-close">×</span>
    </div>
    <div class="chat-body">
      <p>Hello! How can I help you with this problem?</p>
    </div>
    <input type="text" placeholder="Type your question..." class="chat-input" />
    
  `;
  document.body.appendChild(chatBox);

  // Toggle chat
  button.addEventListener("click", () => {
    chatBox.classList.toggle("show");
  });

  document.getElementById("chat-close").addEventListener("click", () => {
    chatBox.classList.remove("show");
  });

  //helper func

  function getLeetCodeProblemInfo() {
    const title = document.title.split(" - ")[0];

    const descriptionEl =
      document.querySelector('[data-key="description-content"]') ||
      document.querySelector("div[class*='description__']") ||
      document.querySelector('div[data-track-load="description_content"]') ||
      document.querySelector("div[class*='content__']");

    const description = descriptionEl
      ? descriptionEl.innerText.trim().replace(/\n{3,}/g, "\n\n")
      : "No description found.";

    let language = "Unknown";
    const langButton = document.querySelector('button[aria-haspopup="dialog"]');

    if (langButton) {
      const langText = langButton.innerText.trim();
      if (langText) {
        language = langText;
      }
    }

    return { title, description, language };
  }

  //helper func

  function formatMarkdown(text) {
    return text
      .replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => {
        const rawCode = code.trim();
        const escapedCode = rawCode.replace(/</g, "&lt;").replace(/>/g, "&gt;");

        return `
        <div class="code-wrapper">
          <button class="copy-btn" data-code="${encodeURIComponent(
            rawCode
          )}" title="Copy code">⧉</button>
          <pre class="code-block"><code class="language-${
            lang || "text"
          }">${escapedCode}</code></pre>
        </div>
      `;
      })
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");
  }

  // Handle question input

  document
    .querySelector(".chat-input")
    .addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        const question = e.target.value.trim();
        if (!question) return;

        const chatBody = document.querySelector(".chat-body");
        const userMsg = document.createElement("p");
        userMsg.style.color = "#00ffe7";
        userMsg.innerText = `You: ${question}`;
        chatBody.appendChild(userMsg);
        chatBody.scrollTop = chatBody.scrollHeight; //// Auto-scroll

        e.target.value = "";

        chrome.storage.sync.get(["geminiKey"], (result) => {
          const apiKey = result.geminiKey;
          if (!apiKey) {
            const error = document.createElement("p");
            error.innerText =
              "API key not set. Please set it in the extension options.";
            chatBody.appendChild(error);
            return;
          }

          const loading = document.createElement("p");
          loading.innerText = "LeetPilot is typing...";
          chatBody.appendChild(loading);

          const { title, description, language } = getLeetCodeProblemInfo();
          // console.log("title", title);
          // console.log("description", description);
          // console.log("language", language);

          let finalPrompt = "";

          const codeLines = [...document.querySelectorAll(".view-line")].map(
            (el) => el.innerText
          );
          const fullCode = codeLines.join("\n").trim();
          // console.log(fullCode);

          if (question.toLowerCase().includes("hint")) {
            finalPrompt = `Give 2 full hints to help solve the LeetCode problem titled "${title}". Just give hints. Problem description:\n${description}`;
          } else if (
            question.toLowerCase().includes("code in cpp") ||
            question.toLowerCase().includes("solve this problem") ||
            question.toLowerCase().includes("solve this") ||
            question.toLowerCase().includes("complete this") ||
            question.toLowerCase().includes("complete the function")
          ) {
            finalPrompt = `You are helping a student solve a LeetCode problem. The problem is titled "${title}". The user wants to complete the following C++ class and function based on the problem requirements.

              Problem description:
              ${description}
              
              C++ function to be completed:
              
             C++ Code:
              \`\`\`cpp
              ${fullCode}
            \`\`\`

              Please complete this C++ function optimally and explain it step-by-step.
                `;
          } else if (["hii", "hello", "hey"].includes(question.toLowerCase())) {
            finalPrompt = `The user greeted you. Respond like a friendly AI assistant and give a short summary of the current LeetCode problem titled "${title}". Describe the goal, and include one example if available. Here's the full description:\n${description}`;
          } else if (question.toLowerCase().includes("explain this")) {
            // Extract LeetCode formatted answer from editor

            if (!fullCode || fullCode.length < 10) {
              finalPrompt = `The user asked to explain the current LeetCode solution, but no solution code is currently visible. Title: ${title}`;
            } else {
              finalPrompt = `Explain the following C++ solution to the LeetCode problem titled "${title}". Include step-by-step logic and reasoning.

              Problem description:
              ${description}

              C++ Code:
              \`\`\`cpp
              ${fullCode}
            \`\`\`
            `;
            }
          } else if (question.toLowerCase().includes("optimize this")) {
            finalPrompt = `The user wants to optimize the current solution to the LeetCode problem titled "${title}". 
              Analyze the current C++ code and suggest optimizations or improvements if possible.
            
              Problem description:
              ${description}
            
              Current Code:
              \`\`\`cpp
              ${fullCode}
              \`\`\`
              `;
          } else if (question.toLowerCase().includes("time complexity")) {
            finalPrompt = `Explain the time and space complexity of the given C++ solution for the LeetCode problem "${title}".
              
              Problem description:
              ${description}
            
              Code:
              \`\`\`cpp
              ${fullCode}
              \`\`\`
              `;
          } else if (question.toLowerCase().includes("brute force")) {
            finalPrompt = `Compare the given C++ solution with a brute-force approach for the LeetCode problem "${title}". 
              Describe how both work, their time complexities, and why the current solution is better.
            
              Problem description:
              ${description}
            
              Code:
              \`\`\`cpp
              ${fullCode}
              \`\`\`
              `;
          } else {
            finalPrompt = `The user has a question about the LeetCode problem "${title}". Description:\n${description}\n\nUser question: ${question}`;
          }

          fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: finalPrompt }] }],
              }),
            }
          )
            .then((res) => res.json())
            .then((data) => {
              loading.remove();
              const reply = document.createElement("div");
              const answer =
                data?.candidates?.[0]?.content?.parts?.[0]?.text ||
                "Service unavailable (503). Please try again in a moment.";
              reply.innerHTML =
                "<strong>LeetPilot:</strong><br>" + formatMarkdown(answer);
              chatBody.appendChild(reply);

              //copy

              setTimeout(() => {
                document.querySelectorAll(".copy-btn").forEach((btn) => {
                  btn.addEventListener("click", () => {
                    const rawCode = decodeURIComponent(
                      btn.getAttribute("data-code")
                    );
                    navigator.clipboard.writeText(rawCode).then(() => {
                      btn.innerText = "✔";
                      setTimeout(() => (btn.innerText = "⧉"), 1500);
                    });
                  });
                });
              }, 100);
            })
            .catch((err) => {
              loading.remove();
              const error = document.createElement("p");
              error.style.color = "red";
              error.innerText = "Error: " + err.message;
              chatBody.appendChild(error);
            });
        });
      }
    });
}
