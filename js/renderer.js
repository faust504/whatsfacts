
function esc(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function fmtD(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toLocaleString();
}

function nfR(label, value, bold = false, indent = false) {
    const cls = ['nf-row'];
    if (bold) cls.push('nf-row-bold');
    if (indent) cls.push('nf-row-indent');
    return `<div class="${cls.join(' ')}"><span class="nf-label-text">${esc(label)}</span><span class="nf-value-text">${esc(String(value))}</span></div>`;
}

function nfRH(label, valueHtml, bold = false, indent = false) {
    const cls = ['nf-row'];
    if (bold) cls.push('nf-row-bold');
    if (indent) cls.push('nf-row-indent');
    return `<div class="${cls.join(' ')}"><span class="nf-label-text">${esc(label)}</span><span class="nf-value-text">${valueHtml}</span></div>`;
}

function formatHour(h) {
    if (h === 0) return '12am';
    if (h < 12) return h + 'am';
    if (h === 12) return '12pm';
    return (h - 12) + 'pm';
}

function formatMonthLabel(monthStr) {
    const [y, m] = monthStr.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[parseInt(m, 10) - 1] + " '" + y.slice(-2);
}

function buildFunFacts(d) {
    const FACTS = [];
    const top = d.senders[0];

    if (top) {
        const pct = ((top.count / d.totalMessages) * 100).toFixed(1);
        FACTS.push(`<strong>${esc(top.name)}</strong> is the main character (${pct}% of messages).`);
    }

    const mostInitiator = d.uniqueSenders.reduce((a, b) => d.initiatorScore[a] > d.initiatorScore[b] ? a : b);
    if (d.initiatorScore[mostInitiator] > 5) FACTS.push(`<strong>${esc(mostInitiator)}</strong> is the conversation starter (revived the chat ${d.initiatorScore[mostInitiator]} times).`);

    d.uniqueSenders.forEach(s => {
        const vel = d.responseVelocity[s];
        if (vel.count > 10) {
            const avgMin = Math.round((vel.totalMs / vel.count) / 60000);
            if (avgMin < 2) FACTS.push(`<strong>${esc(s)}</strong> replies instantly (avg < 2 mins). Get a life?`);
            else if (avgMin > 60) FACTS.push(`<strong>${esc(s)}</strong> takes forever to reply (avg ${Math.floor(avgMin / 60)} hours).`);
        }
    });

    const doubleTexter = d.uniqueSenders.reduce((a, b) => d.doubleTexting[a] > d.doubleTexting[b] ? a : b);
    if (d.doubleTexting[doubleTexter] > 20) FACTS.push(`<strong>${esc(doubleTexter)}</strong> loves double-texting (${fmtD(d.doubleTexting[doubleTexter])} times).`);

    const yapper = d.uniqueSenders.reduce((a, b) => d.longestMonologue[a] > d.longestMonologue[b] ? a : b);
    if (d.longestMonologue[yapper] > 5) FACTS.push(`<strong>${esc(yapper)}</strong> once sent ${d.longestMonologue[yapper]} messages in a row. Yapper.`);

    const owl = d.uniqueSenders.reduce((a, b) => d.nightOwl[a] > d.nightOwl[b] ? a : b);
    if (d.nightOwl[owl] > 50) FACTS.push(`<strong>${esc(owl)}</strong> is a certified Night Owl 🦉 (${fmtD(d.nightOwl[owl])} late night msgs).`);

    const polite = d.uniqueSenders.reduce((a, b) => d.politeness[a] > d.politeness[b] ? a : b);
    if (d.politeness[polite] > 5) FACTS.push(`<strong>${esc(polite)}</strong> is the most polite one here 🌸`);

    const clown = d.uniqueSenders.reduce((a, b) => d.laughTrack[a] > d.laughTrack[b] ? a : b);
    if (d.laughTrack[clown] > 20) FACTS.push(`<strong>${esc(clown)}</strong> laughs at everything (${fmtD(d.laughTrack[clown])} times).`);

    if (d.uniqueSenders.length === 2) {
        if (d.syncRatio > 80) FACTS.push(`Sync Ratio: <strong>${d.syncRatio}%</strong>. You two are basically the same person.`);
        else if (d.syncRatio < 40) FACTS.push(`Sync Ratio: <strong>${d.syncRatio}%</strong>. Opposites attract?`);
    }

    if (d.drySpells > 3) FACTS.push(`Longest silence: <strong>${d.drySpells} days</strong>. Talk more!`);
    if (d.longestStreak > 7) FACTS.push(`Chat streak record: <strong>${d.longestStreak} consecutive days</strong> of talking! 🔥`);

    const mostFirst = d.uniqueSenders.reduce((a, b) => d.firstTexter[a] > d.firstTexter[b] ? a : b);
    if (d.firstTexter[mostFirst] > 10) FACTS.push(`<strong>${esc(mostFirst)}</strong> texts first most days (${d.firstTexter[mostFirst]} times). Dedicated.`);

    const mostLovey = d.uniqueSenders.reduce((a, b) => d.loveMeter[a] > d.loveMeter[b] ? a : b);
    if (d.loveMeter[mostLovey] > 20) FACTS.push(`<strong>${esc(mostLovey)}</strong> is the biggest romantic 💕 (${fmtD(d.loveMeter[mostLovey])} love msgs).`);

    const swearer = d.uniqueSenders.reduce((a, b) => d.swearCount[a] > d.swearCount[b] ? a : b);
    if (d.swearCount[swearer] > 10) FACTS.push(`<strong>${esc(swearer)}</strong> has the dirtiest mouth 🤬 (${fmtD(d.swearCount[swearer])} swear words).`);

    const emojiAddict = d.uniqueSenders.reduce((a, b) => d.emojiOnlyMsgs[a] > d.emojiOnlyMsgs[b] ? a : b);
    if (d.emojiOnlyMsgs[emojiAddict] > 20) FACTS.push(`<strong>${esc(emojiAddict)}</strong> sends ${fmtD(d.emojiOnlyMsgs[emojiAddict])} emoji-only messages. 🎭`);

    const deleter = d.uniqueSenders.reduce((a, b) => d.deletedCount[a] > d.deletedCount[b] ? a : b);
    if (d.deletedCount[deleter] > 10) FACTS.push(`<strong>${esc(deleter)}</strong> deleted ${d.deletedCount[deleter]} messages. What are you hiding? 👀`);

    if (d.conversationCount > 10) FACTS.push(`You've started <strong>${d.conversationCount}</strong> separate conversations.`);

    const deepTalker = d.uniqueSenders.reduce((a, b) => d.lateNightDeepTalks[a] > d.lateNightDeepTalks[b] ? a : b);
    if (d.lateNightDeepTalks[deepTalker] > 50) FACTS.push(`<strong>${esc(deepTalker)}</strong> loves midnight deep talks 🌙 (${fmtD(d.lateNightDeepTalks[deepTalker])} msgs).`);

    if (d.dailyAvgMessages > 50) FACTS.push(`You average <strong>${d.dailyAvgMessages} messages per day</strong>.`);

    // B2 facts
    const ghoster = d.uniqueSenders.reduce((a, b) => d.ghostedBy[a] > d.ghostedBy[b] ? a : b);
    if (d.ghostedBy[ghoster] > 10) FACTS.push(`<strong>${esc(ghoster)}</strong> is the biggest ghoster 👻 (${d.ghostedBy[ghoster]}×).`);

    const killer = d.uniqueSenders.reduce((a, b) => d.conversationKiller[a] > d.conversationKiller[b] ? a : b);
    if (d.conversationKiller[killer] > 5) FACTS.push(`<strong>${esc(killer)}</strong> is the conversation killer ☠️ (${d.conversationKiller[killer]}×).`);

    const burster = d.uniqueSenders.reduce((a, b) => d.burstCount[a] > d.burstCount[b] ? a : b);
    if (d.burstCount[burster] > 100) FACTS.push(`<strong>${esc(burster)}</strong> sends rapid-fire bursts ⚡ (${fmtD(d.burstCount[burster])}).`);

    if (d.longestResponseChain > 20) FACTS.push(`Longest rally: <strong>${d.longestResponseChain} alternating replies</strong> 🏓`);

    if (d.compatibilityScore > 75 && d.uniqueSenders.length === 2) FACTS.push(`Compatibility: <strong>${d.compatibilityScore}%</strong>. Soulmates! ✨`);
    else if (d.compatibilityScore > 0 && d.compatibilityScore < 40 && d.uniqueSenders.length === 2) FACTS.push(`Compatibility: <strong>${d.compatibilityScore}%</strong>. How are you still friends?`);

    if (d.longestMessage.wordCount > 50) FACTS.push(`<strong>${esc(d.longestMessage.sender)}</strong> wrote a novel once (${d.longestMessage.wordCount} words) 📖`);
    if (d.hottestHourRecord.count > 50) FACTS.push(`Hottest hour ever: <strong>${d.hottestHourRecord.count} msgs</strong> 🔥`);

    // B3 facts
    const mostEnthusiastic = d.uniqueSenders.reduce((a, b) => d.enthusiasmScore[a] > d.enthusiasmScore[b] ? a : b);
    if (d.enthusiasmScore[mostEnthusiastic] > 40) FACTS.push(`<strong>${esc(mostEnthusiastic)}</strong> is the most enthusiastic 🎉 (score: ${d.enthusiasmScore[mostEnthusiastic]}/100)`);

    if (d.chatVelocity > 2) FACTS.push(`Chat velocity: <strong>${d.chatVelocity} msgs/min</strong> during active conversations.`);

    if (d.dormantPeriods > 3) FACTS.push(`The chat went dormant <strong>${d.dormantPeriods} times</strong> 💤`);

    const bestEffort = d.uniqueSenders.reduce((a, b) => d.typingEffort[a] > d.typingEffort[b] ? a : b);
    if (d.typingEffort[bestEffort] > 60) FACTS.push(`<strong>${esc(bestEffort)}</strong> puts the most effort into texting ✍️ (${d.typingEffort[bestEffort]}/100)`);

    const sa = d.seasonalActivity;
    const seasons = [['Spring 🌸', sa.spring], ['Summer ☀️', sa.summer], ['Fall 🍂', sa.fall], ['Winter ❄️', sa.winter]];
    const topSeason = seasons.sort((a, b) => b[1] - a[1])[0];
    if (topSeason[1] > 0) FACTS.push(`Most active season: <strong>${topSeason[0]}</strong> (${fmtD(topSeason[1])} msgs).`);

    if (FACTS.length === 0) return "Not enough data for fun facts.";
    return FACTS;
}

function renderLabel(d, sections, activeRange, customPfp = null) {
    function esc(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    const inner = document.getElementById('nfInner');

    const fDate = ds => {
        if (!ds) return '';
        const p = ds.split('-');
        const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${mo[parseInt(p[1], 10) - 1]} ${parseInt(p[2], 10)}, ${p[0]}`;
    };

    let nameHtml = 'Analysis';
    if (d.uniqueSenders.length === 2) nameHtml = `${d.uniqueSenders[0]} & ${d.uniqueSenders[1]}`;
    else if (d.uniqueSenders.length > 2) nameHtml = `${d.uniqueSenders.length} People Chat`;

    let subHtml = '';
    if (d.startDate && d.endDate) subHtml = `${fDate(d.startDate)} – ${fDate(d.endDate)}`;

    let html = '';

    // HEADER
    html += '<div class="nf-profile">';
    if (customPfp) {
        html += `<div class="nf-pfp-placeholder" style="background:none;padding:0;overflow:hidden;"><img src="${customPfp}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;"></div>`;
    } else {
        html += `<div class="nf-pfp-placeholder">WA</div>`;
    }
    html += `<div class="nf-profile-info"><div class="nf-profile-name">${esc(nameHtml)}</div><div class="nf-profile-sub">${subHtml}</div></div></div>`;
    html += `<div class="nf-title-row"><div class="nf-title">Nutrition Facts</div><span class="nf-badge">for <strong>WhatsApp</strong></span></div>`;



    html += `<span class="nf-bar-thick"></span>
<div class="nf-serving">Serving Size <span class="nf-serving-detail">${d.totalMessages.toLocaleString()} msgs</span></div>
<span class="nf-bar-medium"></span>
<div class="nf-amount-header">Amount Per Serving</div>
<div class="nf-big-row"><span class="nf-big-label">Total Words</span><span class="nf-big-value">${d.totalWords.toLocaleString()}</span><span class="nf-big-right">100%</span></div>
<span class="nf-bar-medium"></span>`;

    // ===== OVERVIEW =====
    if (sections.has('overview')) {
        html += `<div class="nf-dv-header">% Daily Value*</div>`;
        html += nfR('Daily Record', d.dailyRecord + ' msgs', true);
        html += nfR('Longest Dry Spell', d.drySpells + ' days', false, true);

        let totalTime = 0, totalCount = 0;
        d.uniqueSenders.forEach(s => { totalTime += d.responseVelocity[s].totalMs; totalCount += d.responseVelocity[s].count; });
        const avgMin = totalCount > 0 ? Math.round((totalTime / totalCount) / 60000) : 0;
        html += nfR('Avg Response Time', avgMin > 60 ? Math.floor(avgMin / 60) + 'hr ' + (avgMin % 60) + 'min' : avgMin + 'min', true);

        if (d.uniqueSenders.length === 2) html += nfR('Sync Ratio', d.syncRatio + '%', true);

        html += nfR('Longest Streak', d.longestStreak + ' days 🔥', true);
        html += nfR('Chat Age', d.totalDaysSpan + ' days', false, true);
        html += nfR('Active Days', d.activeDaysCount + ' (' + Math.round(d.activeDaysCount / Math.max(d.totalDaysSpan, 1) * 100) + '%)', false, true);
        html += nfR('Daily Average', d.dailyAvgMessages + ' msgs/day', false, true);
        html += nfR('Active Weeks', d.activeWeeks.toLocaleString(), false, true);
        html += nfR('Conversations', d.conversationCount.toLocaleString(), false, true);
        html += nfR('Total Emojis', fmtD(d.totalEmojis), false, true);
        html += nfR('Chat Velocity', d.chatVelocity + ' msgs/min', false, true);
        if (d.uniqueSenders.length >= 2) html += nfR('Symmetry Score', d.symmetryScore + '%', false, true);
        html += nfR('Avg Convo Start', formatHour(d.conversationStartHour), false, true);
    }

    // ===== SENDERS =====
    if (sections.has('senders')) {
        html += `<span class="nf-bar-thick"></span><div class="nf-section-head">Leaderboard</div>`;
        html += '<ul class="nf-rank-list">' + d.senders.slice(0, 10).map((s, i) => `
    <li class="nf-rank-item">
        <span class="nf-rank-num">${i + 1}</span>
        <span class="nf-rank-info">
            <span class="nf-rank-name">${esc(s.name)}</span>
            <span class="nf-rank-sub">${fmtD(s.words)} words · ${d.avgMsgLength[s.name]} w/msg · ${fmtD(d.uniqueWords[s.name])} unique words</span>
        </span>
        <span class="nf-rank-stat">${fmtD(s.count)}<span class="nf-rank-stat-sub">${((s.count / d.totalMessages) * 100).toFixed(1)}%</span></span>
    </li>`).join('') + '</ul>';
    }

    // ===== CHAT BEHAVIOR =====
    if (sections.has('behavior')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Chat Behavior</div>`;

        const mostInit = d.uniqueSenders.reduce((a, b) => d.initiatorScore[a] > d.initiatorScore[b] ? a : b);
        html += nfR('Best Initiator', `${esc(mostInit)} (${d.initiatorScore[mostInit]}×)`, false, true);

        const mostFinal = d.uniqueSenders.reduce((a, b) => d.finalWord[a] > d.finalWord[b] ? a : b);
        html += nfR('Final Word', `${esc(mostFinal)} (${d.finalWord[mostFinal]}×)`, false, true);

        const mostFirst = d.uniqueSenders.reduce((a, b) => d.firstTexter[a] > d.firstTexter[b] ? a : b);
        html += nfR('First Texter', `${esc(mostFirst)} (${d.firstTexter[mostFirst]} days)`, false, true);

        const asker = d.uniqueSenders.reduce((a, b) => d.questionMaster[a] > d.questionMaster[b] ? a : b);
        html += nfR('Question Master', `${esc(asker)} (${fmtD(d.questionMaster[asker])}?)`, false, true);

        const ghoster = d.uniqueSenders.reduce((a, b) => d.ghostedBy[a] > d.ghostedBy[b] ? a : b);
        html += nfR('Biggest Ghoster', `${esc(ghoster)} (${d.ghostedBy[ghoster]}×)`, false, true);

        const killer = d.uniqueSenders.reduce((a, b) => d.conversationKiller[a] > d.conversationKiller[b] ? a : b);
        html += nfR('Convo Killer', `${esc(killer)} (${d.conversationKiller[killer]}×)`, false, true);

        const owlP = d.uniqueSenders.reduce((a, b) => d.nightOwl[a] > d.nightOwl[b] ? a : b);
        html += nfR('Night Owl', `${esc(owlP)} (${fmtD(d.nightOwl[owlP])})`, false, true);

        const birdP = d.uniqueSenders.reduce((a, b) => d.earlyBird[a] > d.earlyBird[b] ? a : b);
        html += nfR('Early Bird', `${esc(birdP)} (${fmtD(d.earlyBird[birdP])})`, false, true);

        html += nfR('Conversation Depth', d.conversationDepth + ' msgs/session', false, true);
        html += nfR('Longest Rally', d.longestResponseChain + ' alternating replies', false, true);

        // Reply reciprocity
        if (d.uniqueSenders.length >= 2) {
            const s1 = d.uniqueSenders[0], s2 = d.uniqueSenders[1];
            const aToB = d.replyReciprocity[s1 + '→' + s2] || 0;
            const bToA = d.replyReciprocity[s2 + '→' + s1] || 0;
            const total = aToB + bToA;
            if (total > 0) {
                html += nfR('Reply Balance', `${esc(s1.split(' ')[0])} ${Math.round(aToB / total * 100)}% ↔ ${Math.round(bToA / total * 100)}% ${esc(s2.split(' ')[0])}`, false, true);
            }
        }
    }

    // ===== COMPATIBILITY =====
    if (sections.has('compatibility') && d.uniqueSenders.length >= 2) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Compatibility Score</div>`;

        const score = d.compatibilityScore;
        const grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'F';
        const emoji = score >= 80 ? '💞' : score >= 60 ? '💛' : score >= 40 ? '🤝' : '😬';
        html += `<div class="nf-compat-display"><div class="nf-compat-score">${score}%</div><div class="nf-compat-grade">${grade}</div><div class="nf-compat-emoji">${emoji}</div></div>`;
        html += `<div class="nf-compat-bar-bg"><div class="nf-compat-bar-fill" style="width:${score}%"></div></div>`;

        const s1 = d.uniqueSenders[0], s2 = d.uniqueSenders[1];
        const c1 = d.senders.find(x => x.name === s1)?.count || 0, c2 = d.senders.find(x => x.name === s2)?.count || 0;
        const balance = (c1 + c2) > 0 ? Math.round(Math.min(c1, c2) / Math.max(c1, c2) * 100) : 0;
        html += nfR('Message Balance', balance + '%', false, true);
        html += nfR('Sync Ratio', d.syncRatio + '%', false, true);
    }

    // ===== ENTHUSIASM & EFFORT (NEW) =====
    if (sections.has('effort')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Effort & Enthusiasm</div>`;
        d.uniqueSenders.slice(0, 4).forEach(s => {
            html += `<div class="nf-effort-row">
                <span class="nf-effort-name">${esc(s)}</span>
                <div class="nf-effort-bars">
                    <div class="nf-effort-bar-group">
                        <span class="nf-effort-label">Enthusiasm</span>
                        <div class="nf-effort-bar-bg"><div class="nf-effort-bar-fill nf-bar-enthusiasm" style="width:${d.enthusiasmScore[s]}%"></div></div>
                        <span class="nf-effort-val">${d.enthusiasmScore[s]}</span>
                    </div>
                    <div class="nf-effort-bar-group">
                        <span class="nf-effort-label">Effort</span>
                        <div class="nf-effort-bar-bg"><div class="nf-effort-bar-fill nf-bar-effort" style="width:${d.typingEffort[s]}%"></div></div>
                        <span class="nf-effort-val">${d.typingEffort[s]}</span>
                    </div>
                    <div class="nf-effort-bar-group">
                        <span class="nf-effort-label">Consistency</span>
                        <div class="nf-effort-bar-bg"><div class="nf-effort-bar-fill nf-bar-consistency" style="width:${d.textingConsistency[s]}%"></div></div>
                        <span class="nf-effort-val">${d.textingConsistency[s]}</span>
                    </div>
                </div>
            </div>`;
        });
    }

    // ===== MESSAGE TYPES (NEW) =====
    if (sections.has('msgtypes')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Message Types</div>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const tb = d.messageTypeBreakdown[s];
            const total = tb.text + tb.media + tb.links + tb.questions;
            if (total > 0) {
                const textPct = Math.round(tb.text / total * 100);
                const mediaPct = Math.round(tb.media / total * 100);
                const linkPct = Math.round(tb.links / total * 100);
                const qPct = Math.round(tb.questions / total * 100);
                html += `<div class="nf-row nf-row-bold"><span class="nf-label-text">${esc(s)}</span><span class="nf-value-text"></span></div>`;
                html += `<div class="nf-msgtype-bar">
                    <div class="nf-mt-text" style="width:${textPct}%" title="Text: ${textPct}%">${textPct > 10 ? '💬' + textPct + '%' : ''}</div>
                    <div class="nf-mt-media" style="width:${mediaPct}%" title="Media: ${mediaPct}%">${mediaPct > 10 ? '📷' + mediaPct + '%' : ''}</div>
                    <div class="nf-mt-links" style="width:${linkPct}%" title="Links: ${linkPct}%">${linkPct > 10 ? '🔗' + linkPct + '%' : ''}</div>
                    <div class="nf-mt-questions" style="width:${qPct}%" title="Questions: ${qPct}%">${qPct > 10 ? '❓' + qPct + '%' : ''}</div>
                </div>`;
            }
        });
        html += `<div class="nf-speed-legend">
            <span>💬 Text</span><span>📷 Media</span><span>🔗 Links</span><span>❓ Questions</span>
        </div>`;
    }

    // ===== LOVE METER =====
    if (sections.has('love')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Love Meter 💕</div>`;
        d.uniqueSenders.slice(0, 5).forEach(s => {
            html += nfR(s, `${fmtD(d.loveMeter[s])} 💗`, false, true);
        });
        const totalLove = d.uniqueSenders.reduce((sum, s) => sum + d.loveMeter[s], 0);
        html += nfR('Total Love', `${fmtD(totalLove)} ❤️`, true);
    }

    // ===== VOCABULARY =====
    if (sections.has('words')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Vocabulary & Spirit Emojis</div>`;
        html += '<div class="nf-genre-row" style="margin-bottom:8px;">' + d.topWords.slice(0, 12).map(w => {
            return `<span class="nf-genre-pill">${esc(w.word)} <small style="opacity:0.5">${fmtD(w.count)}</small></span>`;
        }).join('') + '</div>';

        // Spirit Emojis
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const sorted = Object.entries(d.spiritEmoji[s]).sort((a, b) => b[1] - a[1]).slice(0, 5);
            if (sorted.length) html += `<div class="nf-row nf-row-indent"><span class="nf-label-text">${esc(s)}</span><span class="nf-value-text">${sorted.map(([e, c]) => `${e}×${c}`).join(' ')}</span></div>`;
        });

        html += `<span class="nf-bar-thin"></span>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            html += nfR(`${s} diversity`, d.emojiDiversity[s] + ' unique emojis', false, true);
        });

        // Word Trend
        const trendIcon = d.wordTrend.trend === 'longer' ? '📈' : d.wordTrend.trend === 'shorter' ? '📉' : '➡️';
        html += nfR('Message Length Trend', `${trendIcon} ${d.wordTrend.trend} (${d.wordTrend.avgFirst} → ${d.wordTrend.avgSecond} w/msg)`, false, true);

        // Avg Word Length + Vocab Richness
        d.uniqueSenders.slice(0, 3).forEach(s => {
            html += nfR(`${s} word avg`, d.avgWordLength[s] + ' chars · TTR: ' + d.vocabRichness[s], false, true);
        });

        // Longest word
        d.uniqueSenders.slice(0, 3).forEach(s => {
            if (d.longestWordUsed[s].word) {
                html += nfR(`${s} longest word`, d.longestWordUsed[s].word + ' (' + d.longestWordUsed[s].length + ' chars)', false, true);
            }
        });

        // Emoji-to-text ratio
        html += `<span class="nf-bar-thin"></span>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            html += nfR(`${s} emoji/msg`, d.emojiTextRatio[s], false, true);
        });
    }

    // ===== BIGRAMS & CATCHPHRASES =====
    if (sections.has('bigrams')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Top Phrases & Catchphrases</div>`;
        if (d.topBigrams.length > 0) {
            html += '<div class="nf-genre-row" style="margin-bottom:8px;">' + d.topBigrams.slice(0, 10).map(b => {
                return `<span class="nf-genre-pill">${esc(b.phrase)} <small style="opacity:0.5">${fmtD(b.count)}</small></span>`;
            }).join('') + '</div>';
        }
        d.uniqueSenders.slice(0, 3).forEach(s => {
            if (d.catchphrases[s] && d.catchphrases[s].length > 0)
                html += `<div class="nf-row nf-row-indent"><span class="nf-label-text">${esc(s)}'s catchphrases</span><span class="nf-value-text">${d.catchphrases[s].map(c => c.word).join(', ')}</span></div>`;
        });
    }

    // ===== EMOJI EVOLUTION (NEW) =====
    if (sections.has('emojievolution')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Emoji Evolution</div>`;
        html += `<div class="nf-evo-header"><span>First Half</span><span>→</span><span>Second Half</span></div>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const evo = d.emojiEvolution[s];
            if (evo && evo.before.length > 0 && evo.after.length > 0) {
                const beforeStr = evo.before.map(e => e.emoji).join('');
                const afterStr = evo.after.map(e => e.emoji).join('');
                html += `<div class="nf-evo-row">
                    <span class="nf-evo-name">${esc(s)}</span>
                    <span class="nf-evo-emojis">${beforeStr}</span>
                    <span class="nf-evo-arrow">→</span>
                    <span class="nf-evo-emojis">${afterStr}</span>
                </div>`;
            }
        });
    }

    // ===== ACTIVITY HOURS =====
    if (sections.has('hours')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Activity Hours</div>`;
        html += '<div class="nf-hours-chart">';
        const max = Math.max(...d.hourly);
        for (let i = 0; i < 24; i++) {
            const pct = max > 0 ? Math.max((d.hourly[i] / max) * 100, 2) : 0;
            html += `<div class="nf-hour-bar${i === d.mostActiveHour ? ' nf-hour-peak' : ''}"><div class="nf-hour-fill" style="height:${pct}%"></div></div>`;
        }
        html += '</div><div class="nf-hours-labels"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>';
        html += nfR('Peak Hour', formatHour(d.mostActiveHour) + ' (' + fmtD(d.hourly[d.mostActiveHour]) + ' msgs)', true);

        if (d.hottestHourRecord.count > 0)
            html += nfR('Hottest Hour Ever 🔥', `${d.hottestHourRecord.count} msgs at ${formatHour(d.hottestHourRecord.hour)} on ${fDate(d.hottestHourRecord.date)}`, false, true);

        // Weekend vs Weekday split
        const wd = d.weekdayWeekendSplit;
        const wdTotal = wd.weekday + wd.weekend;
        if (wdTotal > 0) {
            html += nfR('Weekday / Weekend', `${Math.round(wd.weekday / wdTotal * 100)}% / ${Math.round(wd.weekend / wdTotal * 100)}%`, false, true);
        }
    }

    // ===== SENDER HOURLY HEATMAP =====
    if (sections.has('senderhours') && d.uniqueSenders.length >= 2) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Who's Active When?</div>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const hourData = d.senderHourly[s];
            const maxH = Math.max(...hourData);
            html += `<div class="nf-sender-hour-label">${esc(s)}</div>`;
            html += '<div class="nf-sender-hour-row">';
            for (let i = 0; i < 24; i++) {
                const opacity = maxH > 0 ? Math.max(0.05, hourData[i] / maxH) : 0.05;
                html += `<div class="nf-sender-hour-cell" style="opacity:${opacity}" title="${formatHour(i)}: ${hourData[i]}"></div>`;
            }
            html += '</div>';
        });
        html += '<div class="nf-hours-labels"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>';

        // Day vs Night
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const dn = d.dayNightRatio[s];
            const total = dn.day + dn.night;
            const dayPct = total > 0 ? Math.round(dn.day / total * 100) : 0;
            html += nfR(`${esc(s)}`, `☀️ ${dayPct}% · 🌙 ${100 - dayPct}%`, false, true);
        });

        // Response time by period
        if (d.uniqueSenders.length >= 2) {
            html += `<span class="nf-bar-thin"></span>`;
            html += nfR('Reply Speed by Period', '', true);
            d.uniqueSenders.slice(0, 2).forEach(s => {
                const rtp = d.responseTimeByPeriod[s];
                const parts = [];
                if (rtp.morning.count > 0) parts.push(`🌅 ${rtp.morning.avg}m`);
                if (rtp.afternoon.count > 0) parts.push(`☀️ ${rtp.afternoon.avg}m`);
                if (rtp.evening.count > 0) parts.push(`🌇 ${rtp.evening.avg}m`);
                if (rtp.night.count > 0) parts.push(`🌙 ${rtp.night.avg}m`);
                html += nfR(`  ${esc(s)}`, parts.join(' · '), false, true);
            });
        }
    }

    // ===== DAY OF WEEK =====
    if (sections.has('dayofweek')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Day of Week</div>`;
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const maxDay = Math.max(...d.dayOfWeek);
        html += '<div class="nf-dow-chart">';
        for (let i = 0; i < 7; i++) {
            const pct = maxDay > 0 ? (d.dayOfWeek[i] / maxDay) * 100 : 0;
            html += `<div class="nf-dow-cell"><div class="nf-dow-bar" style="height:${Math.max(pct, 5)}%;opacity:${Math.max(0.15, pct / 100)}"></div><span class="nf-dow-label">${dayNames[i]}</span><span class="nf-dow-count">${fmtD(d.dayOfWeek[i])}</span></div>`;
        }
        html += '</div>';

        let maxDI = 0, minDI = 0;
        for (let i = 1; i < 7; i++) {
            if (d.dayOfWeek[i] > d.dayOfWeek[maxDI]) maxDI = i;
            if (d.dayOfWeek[i] < d.dayOfWeek[minDI]) minDI = i;
        }
        html += nfR('Most Active', dayNames[maxDI], false, true);
        html += nfR('Least Active', dayNames[minDI], false, true);
    }

    // ===== SEASONAL ACTIVITY (NEW) =====
    if (sections.has('seasonal')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Seasonal Activity</div>`;
        const sa = d.seasonalActivity;
        const total = sa.spring + sa.summer + sa.fall + sa.winter;
        if (total > 0) {
            const seasons = [
                { name: 'Spring 🌸', count: sa.spring, color: '#2ecc71' },
                { name: 'Summer ☀️', count: sa.summer, color: '#f39c12' },
                { name: 'Fall 🍂', count: sa.fall, color: '#e67e22' },
                { name: 'Winter ❄️', count: sa.winter, color: '#3498db' }
            ];
            html += `<div class="nf-season-bar">`;
            seasons.forEach(s => {
                const pct = Math.round(s.count / total * 100);
                html += `<div class="nf-season-seg" style="width:${pct}%;background:${s.color}" title="${s.name}: ${pct}%">${pct > 8 ? pct + '%' : ''}</div>`;
            });
            html += `</div>`;
            seasons.forEach(s => {
                html += nfR(s.name, `${fmtD(s.count)} msgs (${Math.round(s.count / total * 100)}%)`, false, true);
            });
        }
    }

    // ===== MONTHLY TIMELINE =====
    if (sections.has('timeline')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Monthly Timeline</div>`;
        const timeline = d.monthlyTimeline;
        if (timeline.length > 0) {
            const maxMonth = Math.max(...timeline.map(t => t.count));
            html += '<div class="nf-timeline-chart">';
            timeline.forEach(t => {
                const pct = maxMonth > 0 ? Math.max((t.count / maxMonth) * 100, 3) : 0;
                html += `<div class="nf-timeline-bar-wrapper"><div class="nf-timeline-bar" style="height:${pct}%" title="${formatMonthLabel(t.month)}: ${t.count}"></div></div>`;
            });
            html += '</div>';
            html += '<div class="nf-hours-labels">';
            if (timeline.length <= 6) timeline.forEach(t => { html += `<span>${formatMonthLabel(t.month)}</span>`; });
            else {
                html += `<span>${formatMonthLabel(timeline[0].month)}</span>`;
                html += `<span>${formatMonthLabel(timeline[Math.floor(timeline.length / 2)].month)}</span>`;
                html += `<span>${formatMonthLabel(timeline[timeline.length - 1].month)}</span>`;
            }
            html += '</div>';

            let busiest = timeline[0];
            timeline.forEach(t => { if (t.count > busiest.count) busiest = t; });
            html += nfR('Busiest Month', `${formatMonthLabel(busiest.month)} (${fmtD(busiest.count)})`, true);

            // Dormant periods
            if (d.dormantPeriods > 0) html += nfR('Dormant Periods', d.dormantPeriods + ' quiet weeks', false, true);
        }

        // Most Active Month Per Sender
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const mam = d.mostActiveMonthPerSender[s];
            if (mam.month) html += nfR(`${s} peaked`, formatMonthLabel(mam.month) + ` (${fmtD(mam.count)})`, false, true);
        });

        // Dominance Trend
        if (d.uniqueSenders.length >= 2) {
            html += `<span class="nf-bar-thin"></span>`;
            html += nfR('Dominance Trend', '', true);
            d.uniqueSenders.slice(0, 2).forEach(s => {
                const dt = d.dominanceTrend[s];
                const arrow = dt.secondHalf > dt.firstHalf * 1.1 ? '📈 more' : dt.secondHalf < dt.firstHalf * 0.9 ? '📉 less' : '➡️ stable';
                html += nfR(`  ${s}`, arrow, false, true);
            });
        }
    }

    // ===== EMOTIONAL JOURNEY =====
    if (sections.has('emotional') && d.emotionalJourney.length > 2) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Emotional Journey</div>`;
        const ej = d.emotionalJourney;
        const maxAbs = Math.max(...ej.map(e => Math.abs(e.score)), 0.1);
        html += '<div class="nf-emotion-chart"><div class="nf-emotion-midline"></div>';
        ej.forEach(e => {
            const n = e.score / maxAbs;
            const isPos = n >= 0;
            const height = Math.abs(n) * 50;
            const bottom = isPos ? 50 : 50 - height;
            html += `<div class="nf-emotion-bar-wrapper" title="${formatMonthLabel(e.month)}: ${(e.score * 100).toFixed(0)}%"><div class="nf-emotion-bar ${isPos ? 'nf-emotion-pos' : 'nf-emotion-neg'}" style="height:${height}%;bottom:${bottom}%"></div></div>`;
        });
        html += '</div>';
        html += '<div class="nf-hours-labels">';
        if (ej.length <= 6) ej.forEach(e => { html += `<span>${formatMonthLabel(e.month)}</span>`; });
        else {
            html += `<span>${formatMonthLabel(ej[0].month)}</span>`;
            html += `<span>${formatMonthLabel(ej[Math.floor(ej.length / 2)].month)}</span>`;
            html += `<span>${formatMonthLabel(ej[ej.length - 1].month)}</span>`;
        }
        html += '</div><div class="nf-emotion-legend"><span>😊 Positive</span><span>😢 Negative</span></div>';
    }

    // ===== MILESTONES =====
    if (sections.has('milestones') && d.milestones.length > 0) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Milestones 🎯</div>`;
        d.milestones.forEach(m => {
            html += nfR(`Message #${fmtD(m.count)}`, `${fDate(m.date)} by ${m.sender}`, false, true);
        });
    }

    // ===== RECORDS =====
    if (sections.has('records')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Records & Milestones</div>`;
        html += nfR('Most Active Day', `${fDate(d.mostActiveDay.date)} — ${fmtD(d.mostActiveDay.count)} msgs 🏆`, true);
        html += nfR('Chat Birthday', fDate(d.chatBirthday), false, true);

        const yapper = d.uniqueSenders.reduce((a, b) => d.longestMonologue[a] > d.longestMonologue[b] ? a : b);
        html += nfR('Longest Monologue', `${yapper} (${d.longestMonologue[yapper]} in a row)`, false, true);

        if (d.longestMessage.wordCount > 0)
            html += nfR('Longest Message', `${d.longestMessage.sender} (${d.longestMessage.wordCount} words)`, false, true);

        const deleter = d.uniqueSenders.reduce((a, b) => d.deletedCount[a] > d.deletedCount[b] ? a : b);
        html += nfR('Most Deletions', `${deleter} (${d.deletedCount[deleter]}×)`, false, true);

        const editor = d.uniqueSenders.reduce((a, b) => d.editedCount[a] > d.editedCount[b] ? a : b);
        html += nfR('Most Edits', `${editor} (${d.editedCount[editor]}×)`, false, true);

        const shouter = d.uniqueSenders.reduce((a, b) => d.shoutingMatch[a] > d.shoutingMatch[b] ? a : b);
        html += nfR('Caps Lock King', `${shouter} (${fmtD(d.shoutingMatch[shouter])})`, false, true);

        const mediaKing = d.uniqueSenders.reduce((a, b) => d.mediaCount[a] > d.mediaCount[b] ? a : b);
        html += nfR('Media Hoarder', `${mediaKing} (${fmtD(d.mediaCount[mediaKing])})`, false, true);

        const linkKing = d.uniqueSenders.reduce((a, b) => d.linkSharer[a] > d.linkSharer[b] ? a : b);
        html += nfR('Link Sharer', `${linkKing} (${fmtD(d.linkSharer[linkKing])})`, false, true);

        const burster = d.uniqueSenders.reduce((a, b) => d.burstCount[a] > d.burstCount[b] ? a : b);
        html += nfR('Rapid Texter', `${burster} (${fmtD(d.burstCount[burster])})`, false, true);

        d.uniqueSenders.slice(0, 3).forEach(s => {
            html += nfR(`${s} media %`, d.mediaTextRatio[s] + '%', false, true);
        });
    }

    // ===== REPLY SPEED =====
    if (sections.has('replystats')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Reply Speed Profile</div>`;
        d.uniqueSenders.slice(0, 4).forEach(s => {
            const dist = d.replySpeedDist[s];
            const total = dist.fast + dist.normal + dist.slow;
            if (total > 0) {
                const fp = Math.round(dist.fast / total * 100), np = Math.round(dist.normal / total * 100), sp = Math.round(dist.slow / total * 100);
                html += `<div class="nf-row nf-row-bold"><span class="nf-label-text">${esc(s)}</span></div>`;
                html += `<div class="nf-speed-bar">
                    <div class="nf-speed-fast" style="width:${fp}%">${fp > 10 ? fp + '%' : ''}</div>
                    <div class="nf-speed-normal" style="width:${np}%">${np > 10 ? np + '%' : ''}</div>
                    <div class="nf-speed-slow" style="width:${sp}%">${sp > 10 ? sp + '%' : ''}</div>
                </div>`;
            }
        });
        html += `<div class="nf-speed-legend"><span><span class="nf-speed-dot nf-dot-fast"></span>< 1min</span><span><span class="nf-speed-dot nf-dot-normal"></span>1-30min</span><span><span class="nf-speed-dot nf-dot-slow"></span>> 30min</span></div>`;
    }

    // ===== PERSONALITY =====
    if (sections.has('personality')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Personality Profile</div>`;
        d.uniqueSenders.slice(0, 3).forEach(s => {
            const traits = [];
            const score = d.sentimentScore[s];
            if (score > 0.2) traits.push('☀️ Positive');
            else if (score < -0.2) traits.push('🌧️ Moody');
            else traits.push('😐 Neutral');

            if (d.msgLengthDist[s].long > d.msgLengthDist[s].short) traits.push('📝 Essayist');
            else if (d.msgLengthDist[s].short > d.msgLengthDist[s].long * 3) traits.push('⚡ Rapid Fire');
            else traits.push('📱 Balanced');

            if (d.nightOwl[s] > d.earlyBird[s]) traits.push('🌙 Night Owl');
            else traits.push('🌅 Early Bird');

            if (d.doubleTexting[s] > 100) traits.push('💬 Double Texter');
            if (d.emojiDensity[s] / (d.senders.find(x => x.name === s)?.count || 1) > 0.5) traits.push('🎨 Emoji Artist');
            if (d.questionMaster[s] > 100) traits.push('❓ Curious');
            if (d.laughTrack[s] > 100) traits.push('😂 LOL Machine');
            if (d.linkSharer[s] > 50) traits.push('🔗 Link Dumper');
            if (d.loveMeter[s] > 50) traits.push('💕 Romantic');
            if (d.swearCount[s] > 30) traits.push('🤬 Potty Mouth');
            if (d.ghostedBy[s] > 20) traits.push('👻 Ghoster');
            if (d.burstCount[s] > 200) traits.push('💥 Burst Texter');
            if (d.emojiDiversity[s] > 50) traits.push('🌈 Emoji Explorer');
            if (d.vocabRichness[s] > 30) traits.push('📚 Wordsmith');
            if (d.conversationKiller[s] > 20) traits.push('☠️ Convo Killer');
            if (d.mediaTextRatio[s] > 30) traits.push('📷 Media Lover');
            if (d.enthusiasmScore[s] > 50) traits.push('🎉 Enthusiastic');
            if (d.typingEffort[s] > 60) traits.push('✍️ High Effort');

            html += `<div class="nf-wrapped-card"><div class="nf-wrapped-title">${esc(s)}</div><div class="nf-genre-row">${traits.map(t => `<span class="nf-genre-pill">${t}</span>`).join('')}</div></div>`;
        });
    }

    // ===== LANGUAGE =====
    if (sections.has('language')) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Language Analysis</div>`;
        const sw = d.uniqueSenders.reduce((a, b) => d.swearCount[a] > d.swearCount[b] ? a : b);
        html += nfR('Dirtiest Mouth 🤬', `${sw} (${fmtD(d.swearCount[sw])})`, true);
        const pp = d.uniqueSenders.reduce((a, b) => d.politeness[a] > d.politeness[b] ? a : b);
        html += nfR('Most Polite 🌸', `${pp} (${fmtD(d.politeness[pp])})`, false, true);
        const lp = d.uniqueSenders.reduce((a, b) => d.laughTrack[a] > d.laughTrack[b] ? a : b);
        html += nfR('Laughs Most 😂', `${lp} (${fmtD(d.laughTrack[lp])})`, false, true);
        const qp = d.uniqueSenders.reduce((a, b) => d.questionMaster[a] > d.questionMaster[b] ? a : b);
        html += nfR('Most Curious ❓', `${qp} (${fmtD(d.questionMaster[qp])})`, false, true);
        const wp = d.uniqueSenders.reduce((a, b) => d.weekendWarrior[a] > d.weekendWarrior[b] ? a : b);
        html += nfR('Weekend Warrior 🎉', `${wp} (${fmtD(d.weekendWarrior[wp])})`, false, true);
    }

    // ===== SNIPPETS =====
    if (sections.has('snippets') && d.randomSnippets.length > 0) {
        html += `<span class="nf-bar-medium"></span><div class="nf-section-head">Random Chat Snippets 🎲</div>`;
        d.randomSnippets.forEach(snippet => {
            html += `<div class="nf-snippet"><div class="nf-snippet-sender">${esc(snippet.sender)}</div><div class="nf-snippet-content">"${esc(snippet.content)}"</div><div class="nf-snippet-date">${fDate(snippet.date)}</div></div>`;
        });
    }

    // ===== FUN FACTS =====
    if (sections.has('funfacts')) {
        const facts = buildFunFacts(d);
        if (Array.isArray(facts) && facts.length > 0) {
            html += `<span class="nf-bar-thick"></span><div class="nf-section-head">Fun Facts</div>`;
            html += `<div class="nf-funfact-list">${facts.map(f => `<div class="nf-funfact-item">${f}</div>`).join('')}</div>`;
        } else {
            html += `<div class="nf-funfact">${facts}</div>`;
        }
        // Chat summary
        if (d.chatSummary) html += `<div class="nf-summary">${esc(d.chatSummary)}</div>`;
    }

    // FOOTER
    html += `<div class="nf-subtitle">${activeRange !== 'all' ? timeRangeLabel : 'Lifetime Chat History'}</div>`;
    html += `<div class="nf-footer"><strong>*</strong> Percent Daily Values are based on your messages. Your chat summary may vary. Contains no actual nutritional value.</div>`;
    html += `<div class="nf-watermark">WAFacts</div>`;
    inner.innerHTML = html;
}
