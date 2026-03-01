/***********************************
 * 11. AI CHATBOT ENGINE           *
 ***********************************/

/* ─── State ─── */
const chatbotState = {
    alumni: { initialized: false, history: [], queryCount: 0, lastIntent: null },
    admin: { initialized: false, history: [], queryCount: 0, lastIntent: null }
};

/* ─── Init ─── */
function initSRNMCChatbot(role) {
    const state = chatbotState[role];
    const inputId = role === 'alumni' ? 'alumni-ai-input' : 'admin-ai-input';
    const sendId = role === 'alumni' ? 'alumni-ai-send' : 'admin-ai-send';
    if (!state.initialized) {
        const btn = qs(`#${sendId}`); if (btn) btn.addEventListener('click', () => submitAIMessage(role));
        const input = qs(`#${inputId}`); if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) submitAIMessage(role); });
        state.initialized = true;
    }
    const mc = qs(`#${role}-ai-messages`);
    if (mc && mc.children.length === 0) {
        const name = currentUser ? currentUser.name : null;
        if (role === 'alumni') {
            const greeting = name
                ? `👋 Welcome back, <strong>${name}</strong>! I'm your SRNMC AI Assistant.<br><br>I can help you with <strong>events</strong>, <strong>documents</strong>, <strong>jobs</strong>, <strong>mentors</strong>, your <strong>profile</strong>, and more. What would you like to know?`
                : `👋 Welcome to SRNMC AI Assistant! Ask me anything about events, jobs, documents, or type <strong>help</strong> to see all features.`;
            appendChatBubble(role, 'bot', greeting);
            appendSuggestions(role, ['Show upcoming events', 'Available jobs', 'My documents', 'Find a mentor', 'Help']);
        } else {
            appendChatBubble(role, 'bot', `🛡️ <strong>SRNMC Admin AI</strong> is ready.<br><br>I can help you manage alumni, review documents, view platform analytics, check events/jobs, and send broadcasts. What would you like to do?`);
            appendSuggestions(role, ['List all alumni', 'Pending documents', 'Platform analytics', 'Upcoming events', 'Help']);
        }
    }
}

/* ─── Submit message ─── */
function submitAIMessage(role) {
    const inputId = role === 'alumni' ? 'alumni-ai-input' : 'admin-ai-input';
    const input = qs(`#${inputId}`); if (!input) return;
    const text = input.value.trim(); if (!text) return;
    appendChatBubble(role, 'user', text);
    input.value = '';
    const state = chatbotState[role];
    state.history.push({ q: text.toLowerCase(), ts: Date.now() });
    if (state.history.length > 5) state.history.shift();
    state.queryCount++;
    // Remove previous suggestion chips so conversation stays clean
    qs(`#${role}-ai-messages`)?.querySelectorAll('.ai-suggestions').forEach(el => el.remove());
    showTyping(role);
    const result = buildResponse(role, text, state);
    state.lastIntent = result.intent;
    // Proportional delay based on response length
    const delay = Math.min(600 + result.response.length * 1.1, 2400);
    setTimeout(() => {
        hideTyping(role);
        appendChatBubble(role, 'bot', result.response);
        if (result.suggestions && result.suggestions.length) appendSuggestions(role, result.suggestions);
    }, delay);
}

/* ─── Append chat bubble ─── */
function appendChatBubble(role, sender, html) {
    const container = qs(`#${role}-ai-messages`); if (!container) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const bubble = document.createElement('div');
    bubble.className = `srnmc-bubble srnmc-bubble--${sender}`;
    if (sender === 'bot') {
        bubble.innerHTML = `<div class="srnmc-bubble-avatar">🤖</div><div class="srnmc-bubble-body"><div class="srnmc-bubble-text">${html}</div><div class="srnmc-bubble-time">${time}</div></div>`;
    } else {
        const avatarSrc = currentUser ? (currentUser.photo || getAvatarUrl(currentUser.name, 68)) : '';
        const avatarEl = avatarSrc ? `<img src="${avatarSrc}" alt="You">` : '👤';
        bubble.innerHTML = `<div class="srnmc-bubble-body"><div class="srnmc-bubble-text">${escapeHTML(html)}</div><div class="srnmc-bubble-time">${time}</div></div><div class="srnmc-bubble-avatar srnmc-user-avatar">${avatarEl}</div>`;
    }
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
}

/* ─── Follow-up suggestion chips ─── */
function appendSuggestions(role, chips) {
    const container = qs(`#${role}-ai-messages`); if (!container) return;
    const wrap = document.createElement('div');
    wrap.className = 'ai-suggestions';
    wrap.innerHTML = chips.map(c => `<button class="ai-chip" onclick="injectQuestion('${role}','${c.replace(/'/g, "\\'")}')"> ${c}</button>`).join('');
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;
}

function injectQuestion(role, text) {
    const inputId = role === 'alumni' ? 'alumni-ai-input' : 'admin-ai-input';
    const input = qs(`#${inputId}`); if (!input) return;
    input.value = text;
    submitAIMessage(role);
}
window.injectQuestion = injectQuestion;

/* ─── Typing indicator ─── */
function showTyping(role) { const el = qs(`#${role}-typing`); if (el) el.classList.remove('hidden'); }
function hideTyping(role) { const el = qs(`#${role}-typing`); if (el) el.classList.add('hidden'); }

/* ─── Clear chat ─── */
function clearAIChat(role) {
    const c = qs(`#${role}-ai-messages`); if (c) c.innerHTML = '';
    chatbotState[role].history = [];
    chatbotState[role].queryCount = 0;
    chatbotState[role].lastIntent = null;
    if (role === 'alumni') {
        const name = currentUser ? currentUser.name : '';
        appendChatBubble(role, 'bot', `🔄 Chat cleared! Hi again${name ? `, <strong>${name}</strong>` : ''}! What can I help you with?`);
        appendSuggestions(role, ['Show upcoming events', 'Available jobs', 'My documents', 'Find a mentor', 'Donate to SRNMC']);
    } else {
        appendChatBubble(role, 'bot', `🔄 Chat cleared. Admin mode ready. What would you like to manage?`);
        appendSuggestions(role, ['List alumni', 'Pending documents', 'Platform analytics', 'Upcoming events', 'Active jobs']);
    }
}

/* ─── Quick action buttons ─── */
function aiQuickAction(role, action) {
    const queries = {
        events: 'Show upcoming events',
        documents: 'Show my documents',
        jobs: 'Show available jobs',
        profile: 'Show my profile',
        help: 'What can you help me with?',
        alumni: 'List all alumni',
        pending: 'Show pending document requests',
        analytics: 'Show platform analytics',
        broadcast: 'How do I broadcast a message?',
        mentor: 'Show available mentors',
        donate: 'How can I donate?',
        skills: 'What skills do I have?',
        achievements: 'Show achievements',
        fundraising: 'Fundraising details'
    };
    const inputId = role === 'alumni' ? 'alumni-ai-input' : 'admin-ai-input';
    const input = qs(`#${inputId}`);
    if (input) { input.value = queries[action] || 'Help'; submitAIMessage(role); }
}

/* ═══════════════════════════════════════════════════
 * CORE NLP RESPONSE BUILDER
 * Returns { response: string, suggestions: string[], intent: string }
 * ═══════════════════════════════════════════════════ */
function buildResponse(role, question, state) {
    const q = question.toLowerCase();

    // ── Universal: Greetings ──
    if (/^(hi|hello|hey|good morning|good evening|good afternoon|howdy|sup|greetings)[!\s.]*$/.test(q)) {
        const greets = ['Hello! 👋', 'Hi there! 😊', 'Hey! 👋'];
        const g = greets[Math.floor(Math.random() * greets.length)];
        const nameStr = currentUser ? `, <strong>${currentUser.name}</strong>` : '';
        const sugg = role === 'alumni'
            ? ['Show upcoming events', 'Available jobs', 'My documents']
            : ['List alumni', 'Pending approvals', 'Platform analytics'];
        return { response: `${g} Welcome${nameStr}! What would you like to know today?`, suggestions: sugg, intent: 'greet' };
    }

    // ── Universal: Thank you ──
    if (/(thank|thanks|thx|ty\b|great|awesome|perfect|nice one|wonderful|brilliant)/.test(q)) {
        const msgs = ["You're welcome! 😊", "Happy to help! 🤖", "Anytime! Let me know if you need anything else."];
        return { response: msgs[Math.floor(Math.random() * msgs.length)], suggestions: null, intent: 'thanks' };
    }

    // ══════════════════════════════════════
    // ALUMNI ROLE
    // ══════════════════════════════════════
    if (role === 'alumni') {

        // ── Help / capabilities ──
        if (/help|what can you|feature|capabilit|option|how do i|how do you/.test(q)) {
            return {
                response: `🤖 <strong>SRNMC AI Assistant</strong> — Here's what I can do:<br><br>`
                    + `📅 <strong>Events</strong> — View upcoming events & check seats<br>`
                    + `📄 <strong>Documents</strong> — Upload & track certificate/document status<br>`
                    + `💼 <strong>Jobs</strong> — Browse active job listings & apply<br>`
                    + `🤝 <strong>Mentors</strong> — Find AI-matched industry mentors<br>`
                    + `👤 <strong>Profile</strong> — View your profile, skills & company info<br>`
                    + `🏆 <strong>Achievements</strong> — See inspiring alumni accomplishments<br>`
                    + `💰 <strong>Fundraising</strong> — Donate to SRNMC<br>`
                    + `💬 <strong>Communication</strong> — Chat with administration<br><br>`
                    + `💡 <em>Tip:</em> You can type natural questions like "When is the next event?" or "How do I apply for a job?"`,
                suggestions: ['Show upcoming events', 'Available jobs', 'My profile', 'Find a mentor'],
                intent: 'help'
            };
        }

        // ── Events ──
        if (/event|meet|techfest|workshop|festival|reunion|seminar|conference|upcoming|schedule|programme/.test(q)) {
            const list = appData.sampleEvents.map((e, i) =>
                `<br><strong>${i + 1}. ${e.title}</strong><br>`
                + `📅 ${formatDate(e.date)} at ${e.time}<br>`
                + `📍 ${e.venue}<br>`
                + `👥 ${e.registered}/${e.capacity} registered (${Math.round(e.registered / e.capacity * 100)}% full)`
            ).join('<br>');
            return {
                response: `📅 <strong>Upcoming Events (${appData.sampleEvents.length}):</strong>${list}<br><br>👉 Go to <strong>Events</strong> in the sidebar to register!`,
                suggestions: [`Register for ${appData.sampleEvents[0].title}`, 'How many seats are left?', 'Show available jobs'],
                intent: 'events'
            };
        }

        // ── Seat availability follow-up ──
        if (/seat|capacity|space left|how many|available spot|still open|full\?/.test(q)) {
            const info = appData.sampleEvents.map(e => `• <strong>${e.title}</strong>: <strong>${e.capacity - e.registered}</strong> seats left`).join('<br>');
            return { response: `🎟️ Available seats:<br>${info}`, suggestions: ['Register for an event', 'Show all events'], intent: 'seats' };
        }

        // ── Documents ──
        if (/document|upload|certificate|pdf|file|submission|resume|verify|verification|nativity|degree/.test(q)) {
            const userDocs = currentUser ? appData.documents.filter(d => d.userId === currentUser.email) : [];
            const pending = userDocs.filter(d => d.status === 'pending').length;
            const approved = userDocs.filter(d => d.status === 'approved').length;
            const rejected = userDocs.filter(d => d.status === 'rejected').length;
            let resp = `📄 <strong>My Documents</strong><br><br>Total: <strong>${userDocs.length}</strong> · ✅ Approved: <strong>${approved}</strong> · ⏳ Pending: <strong>${pending}</strong> · ❌ Rejected: <strong>${rejected}</strong>`;
            if (userDocs.length) {
                resp += '<br><br>' + userDocs.map(d =>
                    `• <strong>${d.title}</strong> (${d.category}) — <span style="color:${d.status === 'approved' ? '#10B981' : d.status === 'pending' ? '#F59E0B' : '#EF4444'}">${d.status}</span>`
                    + (d.comments ? `<br>  💬 ${d.comments}` : '')
                ).join('<br>');
            }
            resp += `<br><br>📤 To upload: go to <strong>My Documents</strong> → fill the form → click Upload.`;
            return {
                response: resp,
                suggestions: ['What file types are accepted?', 'How long does review take?', 'Show jobs'],
                intent: 'documents'
            };
        }

        // ── File type question ──
        if (/file type|format|accept|what.*file|size limit|max size/.test(q)) {
            return {
                response: `📎 Accepted formats: <strong>PDF</strong> and <strong>JPG / JPEG</strong><br>Maximum file size: <strong>10 MB</strong> per upload.`,
                suggestions: ['Upload a document', 'Show my document status'],
                intent: 'filetype'
            };
        }

        // ── Review time ──
        if (/how long|review time|when.*approv|process.*time|when will|approv.*when/.test(q)) {
            return {
                response: `⏳ Document review typically takes <strong>1–3 business days</strong>. Once reviewed, you'll receive a notification and the status will update in <strong>My Documents</strong>.`,
                suggestions: ['Check my document status', 'Contact admin'],
                intent: 'review_time'
            };
        }

        // ── Jobs ──
        if (/job|career|opportunit|hiring|recruit|work|employ|internship|placement|salary|opening|position/.test(q)) {
            const active = appData.sampleJobs.filter(j => j.status === 'active');
            const applied = currentUser ? appData.jobApplications.filter(a => a.userId === currentUser.email).map(a => a.jobId) : [];
            const list = active.map((j, i) => {
                const hasApplied = applied.includes(j.id);
                return `<br><strong>${i + 1}. ${j.title}</strong><br>`
                    + `🏢 ${j.company} · 📍 ${j.location} · 💰 ${j.salary}<br>`
                    + `⏰ Deadline: ${formatDate(j.deadline)} · ${j.type}${hasApplied ? ' ✅ <em>(Already Applied)</em>' : ''}`;
            }).join('<br>');
            return {
                response: `💼 <strong>Active Job Openings (${active.length}):</strong>${list}<br><br>👉 Visit <strong>Job Board</strong> to apply!`,
                suggestions: ['How do I apply for a job?', 'Check my applications', 'Show upcoming events'],
                intent: 'jobs'
            };
        }

        // ── How to apply ──
        if (/how.*apply|apply.*how|application process|steps to apply/.test(q)) {
            return {
                response: `📝 <strong>How to Apply for a Job:</strong><br>1. Go to <strong>Job Board</strong> in the sidebar<br>2. Browse available positions<br>3. Click <strong>Apply Now</strong> on a listing<br><br>Your application is tracked in your Dashboard under "Applications".`,
                suggestions: ['Show active jobs', 'Check my applications'],
                intent: 'how_apply'
            };
        }

        // ── My applications ──
        if (/my application|i applied|application status|applied for/.test(q)) {
            const applied = currentUser ? appData.jobApplications.filter(a => a.userId === currentUser.email) : [];
            if (!applied.length) {
                return {
                    response: `📋 You haven't applied for any jobs yet.<br><br>Browse active openings in <strong>Job Board</strong> and click Apply Now!`,
                    suggestions: ['Show available jobs'],
                    intent: 'my_apps'
                };
            }
            const list = applied.map(a => `• <strong>${a.jobTitle}</strong> at ${a.company} — <em>${a.status}</em>`).join('<br>');
            return {
                response: `📋 <strong>Your Applications (${applied.length}):</strong><br>${list}`,
                suggestions: ['Show more jobs', 'Show upcoming events'],
                intent: 'my_apps'
            };
        }

        // ── Profile ──
        if (/profile|my info|my detail|who am i|my name|my account|about me/.test(q)) {
            if (!currentUser) return { response: `❌ Please log in to view your profile.`, suggestions: null, intent: 'profile' };
            const skills = (currentUser.skills || []).join(', ') || 'None listed';
            return {
                response: `👤 <strong>Your Profile</strong><br><br>`
                    + `🏷️ Name: <strong>${currentUser.name}</strong><br>`
                    + `📧 Email: ${currentUser.email}<br>`
                    + `🎓 Department: ${currentUser.dept || 'CS'}<br>`
                    + `📅 Batch Year: ${currentUser.year || '2024'}<br>`
                    + `🏙️ City: ${currentUser.city || 'N/A'}<br>`
                    + `🏢 Company: ${currentUser.company || 'N/A'}<br>`
                    + `💡 Skills: ${skills}`,
                suggestions: ['My documents', 'Find a mentor', 'Show achievements'],
                intent: 'profile'
            };
        }

        // ── Skills ──
        if (/skill|expertise|technology|tech stack|what.*know|my skill/.test(q)) {
            if (!currentUser || !currentUser.skills || !currentUser.skills.length) {
                return { response: `💡 No skills are listed on your profile yet. Contact administration to update your profile.`, suggestions: ['View my profile'], intent: 'skills' };
            }
            return {
                response: `💡 <strong>Your Skills:</strong><br>${currentUser.skills.map(s => `• ${s}`).join('<br>')}<br><br>These are used to match you with the best mentors!`,
                suggestions: ['Find a mentor', 'Show jobs matching my skills', 'My profile'],
                intent: 'skills'
            };
        }

        // ── Mentors ──
        if (/mentor|mentorship|guide|connect|coaching|industry expert/.test(q)) {
            const available = appData.mentors.filter(m => m.available);
            const list = available.map(m =>
                `• <strong>${m.name}</strong> — ${m.role} @ ${m.company} (${m.matchScore}% match)<br>  🏷️ ${m.expertise.join(', ')}`
            ).join('<br>');
            return {
                response: `🤝 <strong>Available Mentors (${available.length}):</strong><br><br>${list}<br><br>👉 Visit <strong>Find Mentor</strong> and click <strong>Request Mentorship</strong> to connect!`,
                suggestions: ['How does mentorship work?', 'My profile', 'Show jobs'],
                intent: 'mentor'
            };
        }

        // ── How mentorship works ──
        if (/how.*mentor.*work|mentor.*process|what is mentorship/.test(q)) {
            return {
                response: `🤝 <strong>How Mentorship Works:</strong><br>1. Go to <strong>Find Mentor</strong> in the sidebar<br>2. Browse AI-matched mentors based on your skills<br>3. Click <strong>Request Mentorship</strong> on a mentor's card<br>4. The mentor reviews and accepts / declines your request<br><br>Mentors provide career guidance, project advice, and industry insights!`,
                suggestions: ['Show available mentors', 'My skills', 'My profile'],
                intent: 'mentor_how'
            };
        }

        // ── Achievements ──
        if (/achievement|award|honor|recognition|accomplishment|hall of fame|who won/.test(q)) {
            const list = appData.achievements.map(a =>
                `• ${a.icon} <strong>${a.title}</strong> — ${a.name} (${a.year})<br>  ${a.desc}`
            ).join('<br>');
            return {
                response: `🏆 <strong>Alumni Achievements:</strong><br><br>${list}<br><br>Visit <strong>Achievements</strong> to see the full showcase!`,
                suggestions: ['Show all alumni', 'Find a mentor', 'Show events'],
                intent: 'achievements'
            };
        }

        // ── Fundraising / Donations ──
        if (/donat|fundrai|upi|contribut|support srnmc|fund|financial|scholarship|give back/.test(q)) {
            return {
                response: `💰 <strong>Support SRNMC</strong><br><br>`
                    + `Your donation helps fund scholarships, infrastructure, and student programs.<br><br>`
                    + `💳 <strong>UPI ID:</strong> ${appData.organizationInfo.upiId}<br><br>`
                    + `📊 <strong>Current Campaign Stats:</strong><br>`
                    + `• Total Raised: <strong>₹${appData.fundraisingStats.totalDonations.toLocaleString()}</strong><br>`
                    + `• Donors: <strong>${appData.fundraisingStats.totalDonors}</strong><br>`
                    + `• Active Campaigns: <strong>${appData.fundraisingStats.activeCampaigns}</strong><br><br>`
                    + `👉 Visit <strong>Fundraising</strong> for full details and contribution steps.`,
                suggestions: ['How to donate?', 'Show events', 'My profile'],
                intent: 'fundraising'
            };
        }

        // ── How to donate ──
        if (/how.*donat|donat.*how|steps.*donat|pay.*upi/.test(q)) {
            return {
                response: `💳 <strong>How to Donate:</strong><br>1. Open any UPI app (GPay, PhonePe, Paytm, etc.)<br>2. Enter UPI ID: <strong>${appData.organizationInfo.upiId}</strong><br>3. Enter your preferred amount and complete payment<br><br>Even small contributions make a big impact! 🙏`,
                suggestions: ['Fundraising stats', 'Show events'],
                intent: 'how_donate'
            };
        }

        // ── Contact admin ──
        if (/contact|message admin|reach admin|speak.*admin|admin.*chat|talk.*admin|communicate/.test(q)) {
            return {
                response: `💬 <strong>How to Contact Administration:</strong><br>1. Click <strong>Communication</strong> in the sidebar<br>2. The admin chat window will open<br>3. Type your message and press Send<br><br>Admins typically respond within <strong>24 hours</strong> on working days.`,
                suggestions: ['Go to Communication', 'Show events'],
                intent: 'contact'
            };
        }

        // ── Alumni map / locations ──
        if (/map|location|where.*alumni|city|state|geography|spread|global/.test(q)) {
            const cities = [...new Set(appData.alumniLocations.map(l => l.city))];
            return {
                response: `🌍 SRNMC alumni are spread across <strong>${cities.length} cities</strong>:<br><strong>${cities.join(', ')}</strong><br><br>👉 Visit <strong>Alumni Map</strong> to see the interactive pin map!`,
                suggestions: ['Show all alumni', 'Show achievements'],
                intent: 'map'
            };
        }

        // ── About SRNMC ──
        if (/srnmc|college|institution|university|about|ramasamy|naidu/.test(q)) {
            return {
                response: `🎓 <strong>${appData.organizationInfo.name}</strong><br>📍 ${appData.organizationInfo.address}<br><br>A premier autonomous institution delivering excellence in education. This portal connects our global alumni network for lifelong engagement!`,
                suggestions: ['Show alumni', 'View achievements', 'Help'],
                intent: 'about'
            };
        }

        // ── Password / login help ──
        if (/password|forgot|login issue|can't login|access problem|sign in help/.test(q)) {
            return {
                response: `🔑 If you're having login trouble or have forgotten your password, please:<br>1. Contact administration via <strong>Communication</strong><br>2. Or reach out to your college IT department<br><br>They can reset your credentials promptly.`,
                suggestions: ['Contact admin', 'Help'],
                intent: 'password'
            };
        }

        // ── Alumni network / directory ──
        if (/network|directory|fellow alumni|classmate|batch|department/.test(q)) {
            const total = appData.alumniCredentials.length;
            const depts = [...new Set(appData.alumniCredentials.map(a => a.dept))].join(', ');
            return {
                response: `👥 <strong>Alumni Network</strong><br><br>Total registered alumni: <strong>${total}</strong><br>Departments: <strong>${depts}</strong><br><br>👉 Visit <strong>Alumni Network</strong> to browse and connect with your fellow alumni!`,
                suggestions: ['Show all alumni', 'Find a mentor', 'Alumni map'],
                intent: 'network'
            };
        }

    } // end alumni


    // ══════════════════════════════════════
    // ADMIN ROLE
    // ══════════════════════════════════════
    if (role === 'admin') {

        // ── Help ──
        if (/help|what can you|feature|capabilit|what do you do/.test(q)) {
            return {
                response: `🛡️ <strong>SRNMC Admin AI</strong> — What I can do:<br><br>`
                    + `👥 <strong>Alumni</strong> — List, filter by dept/batch, view company info<br>`
                    + `📋 <strong>Documents</strong> — View pending, approved, rejected status<br>`
                    + `📈 <strong>Analytics</strong> — Full platform statistics overview<br>`
                    + `📅 <strong>Events</strong> — View events with registration counts<br>`
                    + `💼 <strong>Jobs</strong> — List active job postings<br>`
                    + `📢 <strong>Broadcast</strong> — Instructions for messaging alumni<br>`
                    + `🤝 <strong>Mentors</strong> — View mentor availability & match scores<br>`
                    + `💰 <strong>Fundraising</strong> — Donation campaign statistics<br><br>`
                    + `💡 Try: <em>"How many alumni in CS?"</em>, <em>"Show registration stats"</em>, <em>"Approve all pending"</em>`,
                suggestions: ['List all alumni', 'Pending documents', 'Platform analytics', 'Show events'],
                intent: 'help'
            };
        }

        // ── Alumni list / search ──
        if (/alumni|student|member|list|register|show.*people/.test(q)) {
            const deptMap = { cs: 'CS', it: 'IT', ece: 'ECE', mech: 'Mech', computer: 'CS', electronics: 'ECE', mechanical: 'Mech', information: 'IT' };
            let filtered = appData.alumniCredentials;
            let deptLabel = 'All Departments';
            for (const [key, val] of Object.entries(deptMap)) {
                if (q.includes(key)) { filtered = filtered.filter(a => a.dept === val); deptLabel = val; break; }
            }
            const list = filtered.map((a, i) =>
                `${i + 1}. <strong>${a.name}</strong> — ${a.dept} | Batch ${a.year || '2024'} | ${a.city || 'N/A'} @ ${a.company || 'N/A'}`
            ).join('<br>');
            return {
                response: `👥 <strong>Alumni (${filtered.length}) — ${deptLabel}:</strong><br><br>${list}`,
                suggestions: ['Alumni in CS dept', 'Alumni in ECE dept', 'Platform analytics'],
                intent: 'alumni'
            };
        }

        // ── Documents / pending ──
        if (/document|pending|approv|reject|review|submission|certificate|verify/.test(q)) {
            const all = appData.documents;
            const pending = all.filter(d => d.status === 'pending');
            const approved = all.filter(d => d.status === 'approved');
            const rejected = all.filter(d => d.status === 'rejected');
            let resp = `📋 <strong>Document Management</strong><br>`
                + `Total: <strong>${all.length}</strong> · ✅ Approved: <strong>${approved.length}</strong> · ⏳ Pending: <strong>${pending.length}</strong> · ❌ Rejected: <strong>${rejected.length}</strong>`;
            if (pending.length) {
                resp += `<br><br>⏳ <strong>Needs Review (${pending.length}):</strong><br>`
                    + pending.map(d => `• <strong>${d.title}</strong> — ${d.userId} · Uploaded: ${formatDate(d.uploadDate)}`).join('<br>');
                resp += `<br><br>👉 Go to <strong>Documents</strong> → select a document → Approve or Reject.`;
            } else {
                resp += `<br><br>✅ All documents have been reviewed! Great job.`;
            }
            return {
                response: resp,
                suggestions: ['How to bulk approve?', 'Platform analytics', 'List alumni'],
                intent: 'documents'
            };
        }

        // ── Bulk approve ──
        if (/bulk|approve all|bulk approv/.test(q)) {
            return {
                response: `✅ <strong>Bulk Approve All Pending Documents:</strong><br>1. Go to <strong>Documents</strong> view<br>2. Click the <strong>"✅ Bulk Approve"</strong> button at the top right<br>3. All pending documents will be approved instantly and alumni will be notified.`,
                suggestions: ['Show pending documents', 'Platform analytics'],
                intent: 'bulk'
            };
        }

        // ── Analytics / stats ──
        if (/analytic|stat|overview|metric|dashboard|report|summary|number|count|how many/.test(q)) {
            const totalReg = appData.sampleEvents.reduce((s, e) => s + e.registered, 0);
            const pendDocs = appData.documents.filter(d => d.status === 'pending').length;
            const activeJobs = appData.sampleJobs.filter(j => j.status === 'active').length;
            const availMentors = appData.mentors.filter(m => m.available).length;
            return {
                response: `📈 <strong>Platform Analytics</strong><br><br>`
                    + `👥 Total Alumni: <strong>${appData.alumniCredentials.length}</strong><br>`
                    + `📄 Documents: <strong>${appData.documents.length}</strong> total · <strong>${pendDocs}</strong> pending review<br>`
                    + `📅 Events: <strong>${appData.sampleEvents.length}</strong> upcoming · <strong>${totalReg}</strong> total registrations<br>`
                    + `💼 Active Jobs: <strong>${activeJobs}</strong><br>`
                    + `🤝 Available Mentors: <strong>${availMentors}</strong> / ${appData.mentors.length}<br>`
                    + `💰 Fundraising: <strong>₹${appData.fundraisingStats.totalDonations.toLocaleString()}</strong> from <strong>${appData.fundraisingStats.totalDonors}</strong> donors`,
                suggestions: ['Pending documents', 'Show events', 'List alumni'],
                intent: 'analytics'
            };
        }

        // ── Events (admin) ──
        if (/event|schedule|calendar|programme|registration stat/.test(q)) {
            const list = appData.sampleEvents.map((e, i) =>
                `<br><strong>${i + 1}. ${e.title}</strong><br>`
                + `📅 ${formatDate(e.date)} at ${e.time} · 📍 ${e.venue}<br>`
                + `👥 ${e.registered}/${e.capacity} registered (${Math.round(e.registered / e.capacity * 100)}% full) · 🏷️ ${e.category}`
            ).join('<br>');
            return {
                response: `📅 <strong>Upcoming Events (${appData.sampleEvents.length}):</strong>${list}`,
                suggestions: ['Registration stats', 'Platform analytics', 'List alumni'],
                intent: 'events'
            };
        }

        // ── Jobs (admin) ──
        if (/job|posting|position|opening|career|listing/.test(q)) {
            const list = appData.sampleJobs.map((j, i) =>
                `<br><strong>${i + 1}. ${j.title}</strong><br>`
                + `🏢 ${j.company} · 📍 ${j.location} · 💰 ${j.salary}<br>`
                + `⏰ Deadline: ${formatDate(j.deadline)} · ${j.type}`
            ).join('<br>');
            const applCount = appData.jobApplications.length;
            return {
                response: `💼 <strong>Job Listings (${appData.sampleJobs.length}):</strong>${list}<br><br>📋 Total applications received: <strong>${applCount}</strong>`,
                suggestions: ['Platform analytics', 'List alumni'],
                intent: 'jobs'
            };
        }

        // ── Broadcast ──
        if (/broadcast|announce|notify|message all|send.*all|bulk message/.test(q)) {
            return {
                response: `📢 <strong>How to Broadcast a Message:</strong><br>1. Go to <strong>Communication</strong> in the sidebar<br>2. Select an alumni from the Conversations list<br>3. Type your message and click <strong>Send</strong><br><br>💡 The initial welcome message is automatically delivered to all alumni when they log in. Use Communication for targeted or general updates.`,
                suggestions: ['List alumni', 'Platform analytics'],
                intent: 'broadcast'
            };
        }

        // ── Fundraising (admin) ──
        if (/fundrais|donat|upi|contribut|campaign|revenue/.test(q)) {
            return {
                response: `💰 <strong>Fundraising Overview</strong><br><br>`
                    + `💵 Total Raised: <strong>₹${appData.fundraisingStats.totalDonations.toLocaleString()}</strong><br>`
                    + `📊 Average Donation: <strong>₹${appData.fundraisingStats.averageDonation.toLocaleString()}</strong><br>`
                    + `🧑 Total Donors: <strong>${appData.fundraisingStats.totalDonors}</strong><br>`
                    + `📢 Active Campaigns: <strong>${appData.fundraisingStats.activeCampaigns}</strong><br><br>`
                    + `💳 UPI ID: <strong>${appData.organizationInfo.upiId}</strong>`,
                suggestions: ['Platform analytics', 'List alumni'],
                intent: 'fundraising'
            };
        }

        // ── Mentors (admin) ──
        if (/mentor/.test(q)) {
            const list = appData.mentors.map(m =>
                `• <strong>${m.name}</strong> — ${m.role} @ ${m.company} · Match: ${m.matchScore}% · ${m.available ? '✅ Available' : '❌ Unavailable'}`
            ).join('<br>');
            return {
                response: `🤝 <strong>Mentors (${appData.mentors.length}):</strong><br><br>${list}`,
                suggestions: ['Platform analytics', 'List alumni'],
                intent: 'mentors'
            };
        }

        // ── Achievements (admin) ──
        if (/achievement|award|honor/.test(q)) {
            const list = appData.achievements.map(a => `• ${a.icon} <strong>${a.title}</strong> — ${a.name} (${a.year})`).join('<br>');
            return {
                response: `🏆 <strong>Alumni Achievements (${appData.achievements.length}):</strong><br><br>${list}`,
                suggestions: ['List alumni', 'Platform analytics'],
                intent: 'achievements'
            };
        }

    } // end admin


    // ── Shared intelligent fallback ──
    const fallbacks = [
        `🤔 I didn't quite understand that. Could you rephrase? Try: <em>"Show upcoming events"</em>, <em>"What jobs are available?"</em>, or type <strong>help</strong> to see all options.`,
        `🙁 I'm not sure about that one. I can help with <strong>events</strong>, <strong>documents</strong>, <strong>jobs</strong>, <strong>mentors</strong>, and more! Type <strong>help</strong> to explore.`,
        `💬 Hmm, I didn't catch that. Try a more specific question or use the quick-action buttons below!`
    ];
    const sugg = role === 'alumni'
        ? ['Show upcoming events', 'Available jobs', 'My documents', 'Help']
        : ['List alumni', 'Pending documents', 'Platform analytics', 'Help'];
    return {
        response: fallbacks[Math.floor(Math.random() * fallbacks.length)],
        suggestions: sugg,
        intent: 'fallback'
    };
}

/* Backwards-compat shim so any existing callers still work */
function getResponse(role, question) {
    return buildResponse(role, question, chatbotState[role]).response;
}
