
async function processZip(file, collectedFiles) {
    const zip = await JSZip.loadAsync(file);
    for (const [path, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        const name = path.split('/').pop();
        if (name.endsWith('.txt')) {
            collectedFiles.set(name, await entry.async('string'));
        }
    }
}

function readText(f) {
    return new Promise((r, j) => {
        const x = new FileReader();
        x.onload = () => r(x.result);
        x.onerror = () => j();
        x.readAsText(f, 'UTF-8');
    });
}

function parseRawData(collectedFiles) {
    let chatText = '';
    let maxLen = 0;

    for (const [name, text] of collectedFiles) {
        if (text.length > maxLen) {
            maxLen = text.length;
            chatText = text;
        }
    }

    if (!chatText) throw new Error('No chat file found.');

    // NEW: Split by any OS line ending format
    const lines = chatText.split(/\r\n|\n|\r/);
    const messages = [];
    let currentMessage = null;

    // Matches BOTH Android and iOS, plus allows dots/dashes in the date
    const msgRegex = /^\[?(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})[,.]?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[aApP][mM])?)\]?\s*(?:-\s+)?(.*?):\s+(.*)$/;
    const sysRegex = /^\[?(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})[,.]?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[aApP][mM])?)\]?\s*(?:-\s+)?(.*)$/;

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        line = line.replace(/[\uFEFF\u200B\u200C\u200D\u200E\u200F\u00A0\u2060\u2061\u2062\u2063\u2064\u2066\u2067\u2068\u2069\u202A-\u202E\uFFF9\uFFFA\uFFFB]/g, "");
        line = line.replace(/[\u2013\u2014]/g, '-');

        const match = line.match(msgRegex);
        if (match) {
            if (currentMessage) messages.push(currentMessage);
            const [_, dateStr, timeStr, sender, content] = match;
            currentMessage = {
                date: dateStr,
                time: timeStr,
                sender: sender.trim(),
                content: content,
                isSystem: false,
                timestamp: parseDate(dateStr, timeStr)
            };
        } else {
            const sysMatch = line.match(sysRegex);
            if (sysMatch) {
                if (currentMessage) messages.push(currentMessage);
                const [_, dateStr, timeStr, content] = sysMatch;
                currentMessage = {
                    date: dateStr,
                    time: timeStr,
                    sender: 'System',
                    content: content,
                    isSystem: true,
                    timestamp: parseDate(dateStr, timeStr)
                };
            } else {
                if (currentMessage) {
                    currentMessage.content += '\n' + line;
                }
            }
        }
    }
    if (currentMessage) messages.push(currentMessage);

    return messages;
}

function parseDate(dateStr, timeStr) {
    // Standardize all weird date separators to a slash before splitting
    const cleanDate = dateStr.replace(/[.-]/g, '/');
    const [d, m, y] = cleanDate.split('/').map(Number);
    const fullYear = y < 100 ? 2000 + y : y;


    // Handle optional AM/PM
    const isPM = timeStr.toLowerCase().includes('pm');
    const isAM = timeStr.toLowerCase().includes('am');

    // Strip everything except numbers and colons, then split
    const timeParts = timeStr.replace(/[^0-9:]/g, '').split(':').map(Number);
    let hr = timeParts[0];
    const min = timeParts[1] || 0; // Ignore seconds (timeParts[2]) if they exist

    // Convert 12-hour clock to 24-hour clock if AM/PM was used
    if (isPM && hr < 12) hr += 12;
    if (isAM && hr === 12) hr = 0;

    return new Date(fullYear, m - 1, d, hr, min);
}


function filterByRange(messages, range) {
    if (range === 'all' || !messages.length) return messages;
    let lastDate = messages[messages.length - 1].timestamp;
    const cutoff = new Date(lastDate);

    if (range === 'year') cutoff.setFullYear(cutoff.getFullYear() - 1);
    else if (range === '6mo') cutoff.setMonth(cutoff.getMonth() - 6);
    else if (range === '3mo') cutoff.setMonth(cutoff.getMonth() - 3);
    else if (range === 'month') cutoff.setMonth(cutoff.getMonth() - 1);
    else if (range === 'week') cutoff.setDate(cutoff.getDate() - 7);

    return messages.filter(m => m.timestamp >= cutoff);
}

function processData(messages) {
    const stats = {
        totalMessages: 0,           // F1
        totalWords: 0,              // F2
        senders: {},                // F3 — top senders leaderboard
        hourly: new Array(24).fill(0), // F4 — hourly activity
        topWords: {},               // F5 — top words
        startDate: null, endDate: null,
        initiatorScore: {},         // F6
        responseVelocity: {},       // F7
        finalWord: {},              // F8
        doubleTexting: {},          // F9
        vocabEvolution: { firstHalf: {}, secondHalf: {} }, // F10
        sentiment: {},              // F11
        spiritEmoji: {},            // F12
        msgLengthDist: {},          // F13
        ghostingCount: {},
        earlyBird: {},              // F14
        nightOwl: {},               // F15
        weekendWarrior: {},         // F16
        mediaCount: {},             // F17
        politeness: {},             // F18
        laughTrack: {},             // F19
        linkSharer: {},             // F20
        questionMaster: {},         // F21
        shoutingMatch: {},          // F22
        editedCount: {},            // F23
        deletedCount: {},           // F24
        longestMonologue: {},       // F25
        drySpells: 0,               // F26
        dailyRecord: 0,             // F27
        emojiDensity: {},           // F28
        dateMap: {},

        // === BATCH 1 ===
        longestStreak: 0,           // F29
        dayOfWeek: new Array(7).fill(0), // F30
        monthlyActivity: {},        // F31
        avgMsgLength: {},           // F32
        mostActiveDay: { date: '', count: 0 }, // F33
        conversationCount: 0,       // F34
        firstTexter: {},            // F35
        attachmentTypes: {},        // F36
        loveMeter: {},              // F37
        capsRage: {},               // F38
        replySpeedDist: {},         // F39
        emojiOnlyMsgs: {},          // F40
        chatBirthday: null,         // F41
        lateNightDeepTalks: {},     // F42
        wordTrend: { firstHalf: 0, firstHalfCount: 0, secondHalf: 0, secondHalfCount: 0 }, // F43
        mostActiveHour: 0,          // F44
        textingConsistency: {},     // F45
        dailyAvgMessages: 0,        // F46
        swearCount: {},             // F47
        totalEmojis: 0,             // F48
        uniqueWords: {},            // F49
        systemMsgCount: 0,
        totalDaysSpan: 0,           // F50
        activeDaysCount: 0,

        // === BATCH 2 ===
        ghostedBy: {},              // F51
        conversationKiller: {},     // F52
        emojiDiversity: {},         // F53
        topBigrams: {},             // F54
        burstCount: {},             // F55
        vocabRichness: {},          // F56
        catchphrases: {},           // F57
        conversationDepth: 0,       // F58
        dayNightRatio: {},          // F59
        sharedActiveHours: [],
        hottestHourRecord: { date: '', hour: 0, count: 0 }, // F60
        mediaTextRatio: {},         // F61
        milestones: [],             // F62
        emotionalJourney: [],       // F63
        randomSnippets: [],         // F64
        avgWordLength: {},          // F65
        longestMessage: { sender: '', content: '', wordCount: 0, date: '' }, // F66
        longestResponseChain: 0,    // F67
        compatibilityScore: 0,      // F68
        senderHourly: {},           // F69

        // === BATCH 3 — THE FINAL PUSH ===
        enthusiasmScore: {},        // F70 — excl marks + emoji density + caps
        messageTypeBreakdown: {},   // F71 — text/media/links/questions
        chatVelocity: 0,            // F72 — msgs/min during active sessions
        emojiEvolution: {},         // F73 — first vs second half top emojis
        replyReciprocity: {},       // F74 — A→B vs B→A reply balance
        conversationStartHour: { total: 0, count: 0 }, // F75 — avg hour convos begin
        seasonalActivity: { spring: 0, summer: 0, fall: 0, winter: 0 }, // F76
        longestWordUsed: {},        // F77 — per sender
        vocabGrowth: {},            // F78 — unique words per quarter
        dormantPeriods: 0,          // F79 — weeks with <25% of avg
        typingEffort: {},           // F80 — composite effort score per sender
        weekdayWeekendSplit: { weekday: 0, weekend: 0 }, // F81
        responseTimeByPeriod: {},   // F82 — morning/afternoon/evening/night reply speed
        mostActiveMonthPerSender: {},// F83
        dominanceTrend: {},         // F84 — who's talking more over time
        emojiTextRatio: {},         // F85 — emoji per message per sender
        chatSummary: '',            // F86 — auto-generated summary sentence

        syncRatio: 0,
        activeWeeks: 0,             // F87
        symmetryScore: 0,           // F88
        questionRate: {},           // F89
        lateNightRate: {},          // F90
        emojiRichness: {},          // F91
        burstRate: {},              // F92
    };

    if (messages.length === 0) return stats;

    // === HELPER SETS ===
    const stopWords = new Set(['the', 'and', 'is', 'in', 'to', 'of', 'a', 'i', 'you', 'it', 'for', 'on', 'with', 'that', 'this', 'my', 'at', 'be', 'are', 'have', 'was', 'but', 'me', 'not', 'so', "it's", "don't", "can", "just", "like", 'yg', 'ya', 'ga', 'gak', 'di', 'ke', 'dan', 'ini', 'itu', 'dari', 'yang', 'aku', 'kamu', 'dia', 'sama', 'kalo', 'kalau', 'udah', 'sudah', 'tapi', 'ada', 'mau', 'bisa', 'apa', 'kenapa', 'gimana', 'emang', 'banget', 'juga', 'aja', 'sih', 'kok', 'kan', 'dong', 'deh', 'lah', 'ok', 'oke', 'do', 'an', 'or', 'if', 'no', 'yes', 'oh', 'ah', 'um', 'hmm', 'hm', 'eh', 'its', 'im', 'he', 'she', 'we', 'they', 'been', 'had', 'did', 'will', 'would', 'could', 'should']);
    const posWords = new Set(['good', 'great', 'love', 'happy', 'haha', 'lol', 'nice', 'awesome', 'thanks', 'thank', 'yay', 'wkwk', 'bagus', 'suka', 'keren', 'mantap', 'amazing', 'beautiful', 'perfect', 'best', 'cute', 'sweet', 'lovely', 'wow', 'yess', 'lucu', 'gemes', 'sayang', 'senang', 'seneng']);
    const negWords = new Set(['bad', 'sad', 'hate', 'angry', 'no', 'never', 'sorry', 'benci', 'sedih', 'jelek', 'annoying', 'boring', 'ugly', 'worst', 'terrible', 'kesel', 'males', 'capek', 'cape']);
    const swearWords = new Set(['fuck', 'shit', 'damn', 'ass', 'bitch', 'wtf', 'stfu', 'lmfao', 'omfg', 'hell', 'crap', 'anjing', 'anjir', 'anjeng', 'bangsat', 'kontol', 'memek', 'bego', 'goblok', 'tolol', 'bodoh', 'kampret', 'bajingan', 'setan', 'sialan', 'tai', 'taek', 'bgst', 'njir', 'njing', 'asu', 'bacot', 'geblek', 'idiot', 'brengsek']);
    const loveWords = new Set(['love', 'sayang', 'cinta', 'ily', 'imy', 'imu', 'miss', 'missing', 'kangen', 'rindu', 'muah', 'mwah', 'xoxo', 'baby', 'darling', 'dear', 'sweetheart', 'babe', 'luv']);
    const heartEmojis = new Set(['❤', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💗', '💖', '💕', '💞', '💓', '💘', '💝', '🥰', '😍', '😘', '💋', '♥', '♥️', '❣', '❣️']);
    const emojiRegex = /\p{Emoji_Presentation}/gu;
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    const senderNames = new Set();
    messages.forEach(m => { if (!m.isSystem) senderNames.add(m.sender); });
    const senders = [...senderNames];

    // === INIT PER-SENDER ===
    senders.forEach(s => {
        stats.senders[s] = { count: 0, words: 0, media: 0 };
        stats.initiatorScore[s] = 0;
        stats.responseVelocity[s] = { totalMs: 0, count: 0 };
        stats.finalWord[s] = 0;
        stats.doubleTexting[s] = 0;
        stats.sentiment[s] = { score: 0, pos: 0, neg: 0 };
        stats.spiritEmoji[s] = {};
        stats.msgLengthDist[s] = { short: 0, medium: 0, long: 0 };
        stats.ghostingCount[s] = 0;
        stats.earlyBird[s] = 0;
        stats.nightOwl[s] = 0;
        stats.weekendWarrior[s] = 0;
        stats.mediaCount[s] = 0;
        stats.politeness[s] = 0;
        stats.laughTrack[s] = 0;
        stats.linkSharer[s] = 0;
        stats.questionMaster[s] = 0;
        stats.shoutingMatch[s] = 0;
        stats.editedCount[s] = 0;
        stats.deletedCount[s] = 0;
        stats.longestMonologue[s] = 0;
        stats.emojiDensity[s] = 0;
        // B1
        stats.firstTexter[s] = 0;
        stats.attachmentTypes[s] = { photo: 0, video: 0, audio: 0, sticker: 0, doc: 0, gif: 0, contact: 0, location: 0 };
        stats.loveMeter[s] = 0;
        stats.capsRage[s] = 0;
        stats.replySpeedDist[s] = { fast: 0, normal: 0, slow: 0 };
        stats.emojiOnlyMsgs[s] = 0;
        stats.lateNightDeepTalks[s] = 0;
        stats.swearCount[s] = 0;
        stats.uniqueWords[s] = new Set();
        // B2
        stats.ghostedBy[s] = 0;
        stats.conversationKiller[s] = 0;
        stats.emojiDiversity[s] = new Set();
        stats.burstCount[s] = 0;
        stats.dayNightRatio[s] = { day: 0, night: 0 };
        stats.senderHourly[s] = new Array(24).fill(0);
        // B3
        stats.enthusiasmScore[s] = { excl: 0, emojiCount: 0, capsCount: 0, posCount: 0, msgCount: 0 };
        stats.messageTypeBreakdown[s] = { text: 0, media: 0, links: 0, questions: 0 };
        stats.longestWordUsed[s] = { word: '', length: 0 };
        stats.emojiTextRatio[s] = 0;
        stats.typingEffort[s] = 0;
        stats.responseTimeByPeriod[s] = {
            morning: { total: 0, count: 0 },   // 6-12
            afternoon: { total: 0, count: 0 },  // 12-18
            evening: { total: 0, count: 0 },    // 18-24
            night: { total: 0, count: 0 }       // 0-6
        };
        stats.mostActiveMonthPerSender[s] = { month: '', count: 0 };
        stats.questionRate[s] = 0;
        stats.lateNightRate[s] = 0;
        stats.emojiRichness[s] = 0;
        stats.burstRate[s] = 0;
    });

    // Per-sender word tracking
    const senderWordMaps = {};
    const senderWordTotals = {};
    const senderCharTotals = {};
    const senderWordCountTotals = {};
    senders.forEach(s => {
        senderWordMaps[s] = {};
        senderWordTotals[s] = 0;
        senderCharTotals[s] = 0;
        senderWordCountTotals[s] = 0;
    });

    // Emoji evolution tracking (first half vs second half)
    const emojiFirstHalf = {};
    const emojiSecondHalf = {};
    senders.forEach(s => { emojiFirstHalf[s] = {}; emojiSecondHalf[s] = {}; });

    // Monthly sentiment
    const monthlySentiment = {};
    const hourDayMap = {};

    // Conversation session tracking
    let conversationMsgCount = 0;
    let totalConversations = 0;
    let activeSessionMs = 0;
    let activeSessionMsgs = 0;

    // Response chain tracking
    let currentChainLength = 0;
    let maxChainLength = 0;

    // Reply reciprocity
    const replyPairs = {};

    // Per-sender per-month counts (for dominance trend + most active month)
    const senderMonthly = {};
    senders.forEach(s => { senderMonthly[s] = {}; });

    // Vocab growth tracking (quarterly)
    const quarterlyNewWords = {};
    const seenWordsBeforeQuarter = {};
    senders.forEach(s => {
        quarterlyNewWords[s] = {};
        seenWordsBeforeQuarter[s] = new Set();
    });

    // Weekly counts for dormant period detection
    const weeklyMsgCounts = {};

    let lastTime = messages[0].timestamp;
    let lastSender = messages[0].sender;
    let monologueCount = 1;
    const silenceThresholdMs = 6 * 60 * 60 * 1000;
    const ghostThresholdMs = 12 * 60 * 60 * 1000;
    const burstThresholdMs = 30 * 1000;

    const midPoint = Math.floor(messages.length / 2);
    const dailyFirstTexter = {};

    // Milestones
    let nonSystemCount = 0;
    const milestoneTargets = [100, 500, 1000, 5000, 10000, 25000, 50000, 100000, 200000, 500000];
    let nextMilestoneIdx = 0;
    const snippetCandidates = [];

    // Track last conversation start time for avg conversation start hour
    let lastConvoStartTs = null;

    messages.forEach((msg, idx) => {
        const isSystem = msg.isSystem;
        const sender = msg.sender;
        const ts = msg.timestamp;
        const content = msg.content;

        const dateKey = ts.toISOString().split('T')[0];
        stats.dateMap[dateKey] = (stats.dateMap[dateKey] || 0) + 1;

        if (!stats.startDate || dateKey < stats.startDate) stats.startDate = dateKey;
        if (!stats.endDate || dateKey > stats.endDate) stats.endDate = dateKey;

        stats.dayOfWeek[ts.getDay()]++;

        const monthKey = dateKey.substring(0, 7);
        stats.monthlyActivity[monthKey] = (stats.monthlyActivity[monthKey] || 0) + 1;

        // Season
        const month = ts.getMonth(); // 0-11
        if (month >= 2 && month <= 4) stats.seasonalActivity.spring++;
        else if (month >= 5 && month <= 7) stats.seasonalActivity.summer++;
        else if (month >= 8 && month <= 10) stats.seasonalActivity.fall++;
        else stats.seasonalActivity.winter++;

        // Weekend vs Weekday
        const dow = ts.getDay();
        if (dow === 0 || dow === 6) stats.weekdayWeekendSplit.weekend++;
        else stats.weekdayWeekendSplit.weekday++;

        // Weekly tracking (ISO week approximation)
        const weekKey = dateKey.substring(0, 7) + '-W' + Math.ceil(parseInt(dateKey.substring(8, 10)) / 7);
        weeklyMsgCounts[weekKey] = (weeklyMsgCounts[weekKey] || 0) + 1;

        if (isSystem) {
            stats.systemMsgCount++;
            return;
        }

        stats.totalMessages++;
        nonSystemCount++;
        const hour = ts.getHours();
        stats.hourly[hour]++;
        stats.senderHourly[sender][hour]++;
        stats.senders[sender].count++;

        // Define Types Early for Exclusion
        const cl = content.toLowerCase().trim();
        // Robust media detection: looks for omitted, attached, location, or direct usage of <Media omitted>
        const isMedia = cl.includes('media omitted') || cl.includes('omitted>') || cl.includes('omitted]') || cl.includes('sticker omitted') || cl.includes('audio omitted') || cl.includes('video omitted') || cl.includes('ptt omitted') || cl.includes('location:') || cl.includes('image omitted');

        // Robust system/deleted detection
        const isDeleted = cl.includes('this message was deleted') || cl.includes('you deleted this message') || cl === 'deleted';
        const isEdited = cl.includes('this message was edited');

        const isLink = urlRegex.test(content);
        urlRegex.lastIndex = 0;
        const isQuestion = content.includes('?');

        // Per-sender per-month
        if (!senderMonthly[sender][monthKey]) senderMonthly[sender][monthKey] = 0;
        senderMonthly[sender][monthKey]++;

        // Milestones
        while (nextMilestoneIdx < milestoneTargets.length && nonSystemCount === milestoneTargets[nextMilestoneIdx]) {
            stats.milestones.push({ count: milestoneTargets[nextMilestoneIdx], date: dateKey, sender });
            nextMilestoneIdx++;
        }

        // Hottest Hour
        const hourDayKey = dateKey + ':' + String(hour).padStart(2, '0');
        hourDayMap[hourDayKey] = (hourDayMap[hourDayKey] || 0) + 1;

        // First Texter per day
        if (!dailyFirstTexter[dateKey]) {
            dailyFirstTexter[dateKey] = sender;
            stats.firstTexter[sender]++;
        }

        // Day vs Night
        if (hour >= 6 && hour < 18) stats.dayNightRatio[sender].day++;
        else stats.dayNightRatio[sender].night++;

        // Monthly Sentiment init
        if (!monthlySentiment[monthKey]) monthlySentiment[monthKey] = { pos: 0, neg: 0 };

        // === TYPE BREAKDOWN ===
        if (isMedia) {
            stats.messageTypeBreakdown[sender].media++;
            stats.mediaCount[sender]++;
            stats.senders[sender].media++;
            stats.attachmentTypes[sender].photo++; // default

            if (cl.includes('sticker')) { stats.attachmentTypes[sender].sticker++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('gif')) { stats.attachmentTypes[sender].gif++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('audio') || cl.includes('ptt')) { stats.attachmentTypes[sender].audio++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('video')) { stats.attachmentTypes[sender].video++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('document')) { stats.attachmentTypes[sender].doc++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('contact')) { stats.attachmentTypes[sender].contact++; stats.attachmentTypes[sender].photo--; }
            if (cl.includes('location')) stats.attachmentTypes[sender].location++;
        } else if (isLink) {
            stats.messageTypeBreakdown[sender].links++;
            stats.linkSharer[sender]++;
        } else if (isQuestion) {
            stats.messageTypeBreakdown[sender].questions++;
            stats.questionMaster[sender]++;
        } else {
            stats.messageTypeBreakdown[sender].text++;
        }

        // Non-exclusive question check
        if (!isMedia && !isLink && !isQuestion && content.includes('?')) stats.questionMaster[sender]++;

        // === WORD PROCESSING (Excluding Media/Deleted) ===
        if (!isMedia && !isDeleted && !isEdited) {
            const words = content.toLowerCase().replace(/[^\w\s]|[\d]/g, '').split(/\s+/).filter(w => w.length > 0);
            const validWords = words.filter(w => w.length > 2);
            stats.senders[sender].words += validWords.length;
            stats.totalWords += validWords.length;

            if (words.length < 5) stats.msgLengthDist[sender].short++;
            else if (words.length > 20) stats.msgLengthDist[sender].long++;
            else stats.msgLengthDist[sender].medium++;

            // Longest Single Message
            if (validWords.length > stats.longestMessage.wordCount) {
                stats.longestMessage = { sender, content: content.substring(0, 300), wordCount: validWords.length, date: dateKey };
            }

            // Word Trend
            const isFirstHalf = idx < midPoint;
            if (isFirstHalf) {
                stats.wordTrend.firstHalf += validWords.length;
                stats.wordTrend.firstHalfCount++;
            } else {
                stats.wordTrend.secondHalf += validWords.length;
                stats.wordTrend.secondHalfCount++;
            }

            // Avg Word Length tracking
            words.forEach(w => {
                if (w.length > 1) {
                    senderCharTotals[sender] += w.length;
                    senderWordCountTotals[sender]++;
                }
            });

            // Longest word
            words.forEach(w => {
                if (w.length > stats.longestWordUsed[sender].length && w.length <= 30 && !stopWords.has(w)) {
                    stats.longestWordUsed[sender] = { word: w, length: w.length };
                }
            });

            // Bigrams
            if (validWords.length >= 2) {
                for (let i = 0; i < validWords.length - 1; i++) {
                    const w1 = validWords[i], w2 = validWords[i + 1];
                    if (!stopWords.has(w1) && !stopWords.has(w2)) {
                        const bigram = w1 + ' ' + w2;
                        stats.topBigrams[bigram] = (stats.topBigrams[bigram] || 0) + 1;
                    }
                }
            }

            // Quarterly vocab growth
            const quarter = monthKey.substring(0, 4) + '-Q' + (Math.floor(parseInt(monthKey.substring(5, 7)) / 4) + 1);
            if (!quarterlyNewWords[sender][quarter]) quarterlyNewWords[sender][quarter] = 0;

            // Vocab + Sentiment + Catchphrases
            validWords.forEach(w => {
                if (!stopWords.has(w)) {
                    stats.topWords[w] = (stats.topWords[w] || 0) + 1;
                    const halfMap = isFirstHalf ? stats.vocabEvolution.firstHalf : stats.vocabEvolution.secondHalf;
                    halfMap[w] = (halfMap[w] || 0) + 1;
                    senderWordMaps[sender][w] = (senderWordMaps[sender][w] || 0) + 1;
                    senderWordTotals[sender]++;

                    if (!seenWordsBeforeQuarter[sender].has(w)) {
                        quarterlyNewWords[sender][quarter]++;
                    }
                    seenWordsBeforeQuarter[sender].add(w);
                }
                if (posWords.has(w)) { stats.sentiment[sender].pos++; monthlySentiment[monthKey].pos++; stats.enthusiasmScore[sender].posCount++; }
                if (negWords.has(w)) { stats.sentiment[sender].neg++; monthlySentiment[monthKey].neg++; }
                if (['haha', 'lol', 'wkwk', 'wk', 'aww', 'lmao', 'wkwkwk', 'hahaha', 'hihi', 'kwkw', 'lmfao', 'rofl'].includes(w)) stats.laughTrack[sender]++;
                if (['please', 'thanks', 'thank', 'sorry', 'maaf', 'makasih', 'tolong', 'terimakasih', 'terima'].includes(w)) stats.politeness[sender]++;
                if (swearWords.has(w)) stats.swearCount[sender]++;
                if (loveWords.has(w)) stats.loveMeter[sender]++;
                if (!stopWords.has(w)) stats.uniqueWords[sender].add(w);
            });

            // Enthusiasm: exclamation marks
            const exclCount = (content.match(/!/g) || []).length;
            stats.enthusiasmScore[sender].excl += exclCount;
            stats.enthusiasmScore[sender].msgCount++;

            // Caps / Shouting
            if (content === content.toUpperCase() && content.length > 4 && /[A-Z]/.test(content)) {
                stats.shoutingMatch[sender]++;
                stats.capsRage[sender]++;
                stats.enthusiasmScore[sender].capsCount++;
            }
        }

        // Emojis (skip for media just in case, though unlikely to overlap)
        if (!isMedia && !isDeleted) {
            const emojis = content.match(emojiRegex) || [];
            stats.emojiDensity[sender] += emojis.length;
            stats.totalEmojis += emojis.length;
            stats.enthusiasmScore[sender].emojiCount += emojis.length;
            emojis.forEach(e => {
                stats.spiritEmoji[sender][e] = (stats.spiritEmoji[sender][e] || 0) + 1;
                if (heartEmojis.has(e)) stats.loveMeter[sender]++;
                stats.emojiDiversity[sender].add(e);
                const isFirstHalf = idx < midPoint;
                if (isFirstHalf) emojiFirstHalf[sender][e] = (emojiFirstHalf[sender][e] || 0) + 1;
                else emojiSecondHalf[sender][e] = (emojiSecondHalf[sender][e] || 0) + 1;
            });

            // Emoji-Only Messages
            const strippedContent = content.replace(emojiRegex, '').replace(/\s/g, '');
            if (emojis.length > 0 && strippedContent.length === 0) stats.emojiOnlyMsgs[sender]++;
        }

        if (isDeleted) stats.deletedCount[sender]++;
        if (isEdited) stats.editedCount[sender]++;

        if (hour >= 4 && hour < 11) stats.earlyBird[sender]++;
        if (hour >= 23 || hour < 4) stats.nightOwl[sender]++;
        if (hour >= 0 && hour < 4) stats.lateNightDeepTalks[sender]++;
        if (dow === 0 || dow === 6) stats.weekendWarrior[sender]++;

        // Random Snippet Collection (Exclude media/deleted/edited)
        if (!isMedia && !isDeleted && !isEdited &&
            content.length > 15 && content.length < 200 && Math.random() < 0.002) {
            snippetCandidates.push({ sender, content, date: dateKey });
        }

        // === TEMPORAL ANALYSIS ===
        if (idx > 0) {
            const gap = ts - lastTime;
            conversationMsgCount++;

            // Burst Detection
            if (gap < burstThresholdMs && sender === lastSender) stats.burstCount[sender]++;

            // Active session velocity
            if (gap < silenceThresholdMs) {
                activeSessionMs += gap;
                activeSessionMsgs++;
            }

            if (gap > silenceThresholdMs) {
                stats.initiatorScore[sender]++;
                stats.conversationCount++;
                totalConversations++;
                stats.conversationKiller[lastSender]++;

                // Conversation Start Hour
                stats.conversationStartHour.total += hour;
                stats.conversationStartHour.count++;

                if (conversationMsgCount > 1) stats.conversationDepth += conversationMsgCount;
                conversationMsgCount = 0;
            }

            // Ghosting: >12h no reply, person who JUST replied was the ghoster
            if (gap > ghostThresholdMs && sender !== lastSender) stats.ghostedBy[sender]++;

            if (sender !== lastSender) {
                stats.responseVelocity[sender].totalMs += gap;
                stats.responseVelocity[sender].count++;

                const gapMin = gap / 60000;
                if (gapMin < 1) stats.replySpeedDist[sender].fast++;
                else if (gapMin <= 30) stats.replySpeedDist[sender].normal++;
                else stats.replySpeedDist[sender].slow++;

                // Reply reciprocity
                const pairKey = lastSender + '→' + sender;
                replyPairs[pairKey] = (replyPairs[pairKey] || 0) + 1;

                // Response time by period of day
                if (hour >= 6 && hour < 12) {
                    stats.responseTimeByPeriod[sender].morning.total += gap;
                    stats.responseTimeByPeriod[sender].morning.count++;
                } else if (hour >= 12 && hour < 18) {
                    stats.responseTimeByPeriod[sender].afternoon.total += gap;
                    stats.responseTimeByPeriod[sender].afternoon.count++;
                } else if (hour >= 18) {
                    stats.responseTimeByPeriod[sender].evening.total += gap;
                    stats.responseTimeByPeriod[sender].evening.count++;
                } else {
                    stats.responseTimeByPeriod[sender].night.total += gap;
                    stats.responseTimeByPeriod[sender].night.count++;
                }

                // Response chain
                currentChainLength++;
                if (currentChainLength > maxChainLength) maxChainLength = currentChainLength;
                monologueCount = 1;
            } else {
                stats.doubleTexting[sender]++;
                monologueCount++;
                if (monologueCount > stats.longestMonologue[sender]) stats.longestMonologue[sender] = monologueCount;
                currentChainLength = 0;
            }
        } else {
            // First message starts first conversation
            stats.conversationStartHour.total += hour;
            stats.conversationStartHour.count++;
        }

        // Final Word Logic
        if (idx === messages.length - 1) {
            stats.finalWord[sender]++;
        } else {
            const nextMsg = messages[idx + 1];
            const nextDate = nextMsg.timestamp.toISOString().split('T')[0];
            if (nextDate !== dateKey) stats.finalWord[sender]++;
        }

        lastTime = ts;
        lastSender = sender;
    });

    // ========== FINAL CALCULATIONS ==========

    const sortedDates = Object.keys(stats.dateMap).sort();
    let maxGap = 0, currentStreak = 1, maxStreak = 1;

    if (sortedDates.length > 1) {
        for (let i = 1; i < sortedDates.length; i++) {
            const d1 = new Date(sortedDates[i - 1]);
            const d2 = new Date(sortedDates[i]);
            const diff = (d2 - d1) / (1000 * 60 * 60 * 24);
            if (diff > maxGap) maxGap = diff;
            if (Math.round(diff) === 1) { currentStreak++; if (currentStreak > maxStreak) maxStreak = currentStreak; }
            else currentStreak = 1;
        }
    }

    stats.drySpells = Math.floor(maxGap);
    stats.longestStreak = maxStreak;
    stats.currentStreak = currentStreak;
    stats.dailyRecord = Math.max(...Object.values(stats.dateMap));
    stats.activeDaysCount = sortedDates.length;

    for (const [date, count] of Object.entries(stats.dateMap)) {
        if (count > stats.mostActiveDay.count) stats.mostActiveDay = { date, count };
    }

    let maxHourVal = 0;
    for (let i = 0; i < 24; i++) {
        if (stats.hourly[i] > maxHourVal) { maxHourVal = stats.hourly[i]; stats.mostActiveHour = i; }
    }

    if (stats.startDate && stats.endDate) {
        const start = new Date(stats.startDate), end = new Date(stats.endDate);
        stats.totalDaysSpan = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
    }

    stats.chatBirthday = stats.startDate;
    stats.dailyAvgMessages = stats.activeDaysCount > 0 ? Math.round(stats.totalMessages / stats.activeDaysCount) : 0;

    // Sentiment
    stats.sentimentScore = {};
    senders.forEach(s => {
        const total = stats.sentiment[s].pos + stats.sentiment[s].neg;
        stats.sentimentScore[s] = total > 0 ? ((stats.sentiment[s].pos - stats.sentiment[s].neg) / total) : 0;
    });

    // Avg Message Length
    senders.forEach(s => {
        stats.avgMsgLength[s] = stats.senders[s].count > 0 ? (stats.senders[s].words / stats.senders[s].count).toFixed(1) : 0;
    });

    // Word Trend
    const avgFirst = stats.wordTrend.firstHalfCount > 0 ? stats.wordTrend.firstHalf / stats.wordTrend.firstHalfCount : 0;
    const avgSecond = stats.wordTrend.secondHalfCount > 0 ? stats.wordTrend.secondHalf / stats.wordTrend.secondHalfCount : 0;
    stats.wordTrend.avgFirst = avgFirst.toFixed(2);
    stats.wordTrend.avgSecond = avgSecond.toFixed(2);
    stats.wordTrend.trend = avgSecond > avgFirst * 1.1 ? 'longer' : avgSecond < avgFirst * 0.9 ? 'shorter' : 'stable';

    // Texting Consistency (optimized)
    const senderDailyCounts = {};
    senders.forEach(s => { senderDailyCounts[s] = {}; });
    messages.forEach(m => {
        if (!m.isSystem) {
            const dk = m.timestamp.toISOString().split('T')[0];
            senderDailyCounts[m.sender][dk] = (senderDailyCounts[m.sender][dk] || 0) + 1;
        }
    });
    senders.forEach(s => {
        const dailyCounts = Object.values(senderDailyCounts[s]).filter(c => c > 0);
        if (dailyCounts.length > 1) {
            const mean = dailyCounts.reduce((a, b) => a + b, 0) / dailyCounts.length;
            const variance = dailyCounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyCounts.length;
            const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
            stats.textingConsistency[s] = Math.max(0, Math.min(100, Math.round((1 - Math.min(cv, 2) / 2) * 100)));
        } else { stats.textingConsistency[s] = 50; }
    });

    // UniqueWords → counts
    const uniqueWordCounts = {};
    senders.forEach(s => { uniqueWordCounts[s] = stats.uniqueWords[s].size; });
    stats.uniqueWords = uniqueWordCounts;

    // Emoji Diversity → counts
    const emojiDivCounts = {};
    senders.forEach(s => { emojiDivCounts[s] = stats.emojiDiversity[s].size; });
    stats.emojiDiversity = emojiDivCounts;

    // Vocab Richness (TTR)
    senders.forEach(s => {
        const uniqueCount = Object.keys(senderWordMaps[s]).length;
        const totalCount = senderWordTotals[s];
        stats.vocabRichness[s] = totalCount > 0 ? Math.round(Math.sqrt(uniqueCount / totalCount) * 100) : 0;
    });

    // Catchphrases
    if (senders.length >= 2) {
        senders.forEach(s => {
            stats.catchphrases[s] = [];
            Object.entries(senderWordMaps[s]).filter(([w, c]) => c >= 5).sort((a, b) => b[1] - a[1]).forEach(([word, count]) => {
                let othersCount = 0;
                senders.forEach(other => { if (other !== s) othersCount += (senderWordMaps[other][word] || 0); });
                if (count > othersCount * 5 && stats.catchphrases[s].length < 5) stats.catchphrases[s].push({ word, count });
            });
        });
    }

    // Avg Word Length
    senders.forEach(s => {
        stats.avgWordLength[s] = senderWordCountTotals[s] > 0 ? (senderCharTotals[s] / senderWordCountTotals[s]).toFixed(1) : 0;
    });

    // Conversation Depth
    if (totalConversations > 0) stats.conversationDepth = Math.round(stats.totalMessages / totalConversations);

    // Longest Response Chain
    stats.longestResponseChain = maxChainLength;

    // Hottest Hour Record
    for (const [key, count] of Object.entries(hourDayMap)) {
        if (count > stats.hottestHourRecord.count) {
            const [date, hourStr] = key.split(':');
            stats.hottestHourRecord = { date, hour: parseInt(hourStr), count };
        }
    }

    // Media-to-Text Ratio
    senders.forEach(s => {
        stats.mediaTextRatio[s] = stats.senders[s].count > 0 ? Math.round((stats.mediaCount[s] / stats.senders[s].count) * 100) : 0;
    });

    // Shared Active Hours
    if (senders.length >= 2) {
        for (let h = 0; h < 24; h++) {
            if (senders.slice(0, 2).every(s => stats.senderHourly[s][h] > 0)) stats.sharedActiveHours.push(h);
        }
    }

    // Emotional Journey
    Object.keys(monthlySentiment).sort().forEach(month => {
        const ms = monthlySentiment[month];
        const total = ms.pos + ms.neg;
        stats.emotionalJourney.push({ month, score: total > 0 ? ((ms.pos - ms.neg) / total) : 0, pos: ms.pos, neg: ms.neg });
    });

    // Random Snippets
    stats.randomSnippets = snippetCandidates.sort(() => Math.random() - 0.5).slice(0, 5);

    // ===== BATCH 3 FINAL CALCULATIONS =====

    // F70: Enthusiasm Score (0-100)
    senders.forEach(s => {
        const e = stats.enthusiasmScore[s];
        const mc = e.msgCount || 1;
        const exclPerMsg = Math.min(e.excl / mc, 3) / 3;            // 0-1
        const emojiPerMsg = Math.min(e.emojiCount / mc, 2) / 2;     // 0-1
        const capsRate = Math.min(e.capsCount / mc, 0.2) / 0.2;     // 0-1
        const posRate = Math.min(e.posCount / mc, 0.5) / 0.5;       // 0-1
        stats.enthusiasmScore[s] = Math.round((exclPerMsg * 25 + emojiPerMsg * 35 + capsRate * 15 + posRate * 25));
    });

    // F72: Chat Velocity (msgs per minute during active sessions)
    stats.chatVelocity = activeSessionMs > 0 ? (activeSessionMsgs / (activeSessionMs / 60000)).toFixed(1) : 0;

    // F73: Emoji Evolution
    senders.forEach(s => {
        const topFirst = Object.entries(emojiFirstHalf[s]).sort((a, b) => b[1] - a[1]).slice(0, 3);
        const topSecond = Object.entries(emojiSecondHalf[s]).sort((a, b) => b[1] - a[1]).slice(0, 3);
        stats.emojiEvolution[s] = {
            before: topFirst.map(([e, c]) => ({ emoji: e, count: c })),
            after: topSecond.map(([e, c]) => ({ emoji: e, count: c }))
        };
    });

    // F74: Reply Reciprocity
    stats.replyReciprocity = replyPairs;

    // F75: Avg Conversation Start Hour
    stats.conversationStartHour = stats.conversationStartHour.count > 0
        ? Math.round(stats.conversationStartHour.total / stats.conversationStartHour.count)
        : 12;

    // F77: Longest Word (already computed in loop)

    // F78: Vocab Growth (quarterly)
    senders.forEach(s => { stats.vocabGrowth[s] = quarterlyNewWords[s]; });

    // F79: Dormant Periods
    const weekCounts = Object.values(weeklyMsgCounts);
    if (weekCounts.length > 4) {
        const avgWeekly = weekCounts.reduce((a, b) => a + b, 0) / weekCounts.length;
        const threshold = avgWeekly * 0.25;
        stats.dormantPeriods = weekCounts.filter(c => c < threshold).length;
    }

    // F80: Typing Effort Score (0-100 composite)
    senders.forEach(s => {
        const mc = stats.senders[s].count || 1;
        const avgLen = parseFloat(stats.avgMsgLength[s]) || 0;
        const consistency = stats.textingConsistency[s] || 50;
        const wordsTotal = stats.senders[s].words || 0;
        const wordEffort = Math.min(avgLen / 15, 1) * 40;         // longer msgs = more effort
        const consistencyBonus = (consistency / 100) * 30;          // consistent = effort
        const volumeBonus = Math.min(wordsTotal / 10000, 1) * 30;  // high volume = effort
        stats.typingEffort[s] = Math.round(wordEffort + consistencyBonus + volumeBonus);
    });

    // F83: Most Active Month Per Sender
    senders.forEach(s => {
        let bestMonth = '', bestCount = 0;
        Object.entries(senderMonthly[s]).forEach(([m, c]) => {
            if (c > bestCount) { bestMonth = m; bestCount = c; }
        });
        stats.mostActiveMonthPerSender[s] = { month: bestMonth, count: bestCount };
    });

    // F84: Dominance Trend (who's been talking more in second half vs first half)
    senders.forEach(s => {
        let firstHalfMsgs = 0, secondHalfMsgs = 0;
        const months = Object.keys(senderMonthly[s]).sort();
        const mid = Math.floor(months.length / 2);
        months.forEach((m, i) => {
            if (i < mid) firstHalfMsgs += senderMonthly[s][m];
            else secondHalfMsgs += senderMonthly[s][m];
        });
        stats.dominanceTrend[s] = { firstHalf: firstHalfMsgs, secondHalf: secondHalfMsgs };
    });

    // F85: Emoji-to-Text Ratio
    senders.forEach(s => {
        stats.emojiTextRatio[s] = stats.senders[s].count > 0
            ? (stats.emojiDensity[s] / stats.senders[s].count).toFixed(2) : 0;
    });

    // F86: Chat Summary auto-generated
    // Calculate Sentiment Scores (used for summary & renderer)
    stats.sentimentScore = {};
    senders.forEach(s => {
        const sen = stats.sentiment[s];
        const total = sen.pos + sen.neg;
        stats.sentiment[s].score = total > 0 ? (sen.pos - sen.neg) / total : 0;
        stats.sentimentScore[s] = stats.sentiment[s].score;
    });

    // Find Actual Top Sender
    let topSender = senders[0] || 'Unknown';
    let maxMsgs = 0;
    senders.forEach(s => {
        if (stats.senders[s].count > maxMsgs) {
            maxMsgs = stats.senders[s].count;
            topSender = s;
        }
    });

    const topSenderPct = stats.totalMessages > 0 ? ((stats.senders[topSender].count / stats.totalMessages) * 100).toFixed(0) : 0;
    const periodLabel = stats.totalDaysSpan > 365 ? Math.round(stats.totalDaysSpan / 365) + ' years' : stats.totalDaysSpan + ' days';
    const vibeWord = stats.sentimentScore[topSender] > 0.2 ? 'positive' : stats.sentimentScore[topSender] < -0.2 ? 'moody' : 'balanced';
    stats.chatSummary = `A ${vibeWord} ${periodLabel}-long chat with ${fmtD(stats.totalMessages)} messages. ${topSender} leads with ${topSenderPct}% of messages.`;

    // F68: Compatibility Score
    if (senders.length >= 2) {
        let compat = 50;
        const s1 = senders[0], s2 = senders[1];
        const c1 = stats.senders[s1].count, c2 = stats.senders[s2].count;
        const totalC = c1 + c2;
        const balance = totalC > 0 ? Math.min(c1, c2) / Math.max(c1, c2) : 0;
        compat += balance * 15;

        const v1 = stats.responseVelocity[s1], v2 = stats.responseVelocity[s2];
        const avg1 = v1.count > 0 ? v1.totalMs / v1.count : 0;
        const avg2 = v2.count > 0 ? v2.totalMs / v2.count : 0;
        if (avg1 > 0 && avg2 > 0) compat += (Math.min(avg1, avg2) / Math.max(avg1, avg2)) * 10;

        const wl1 = parseFloat(stats.avgMsgLength[s1]) || 0, wl2 = parseFloat(stats.avgMsgLength[s2]) || 0;
        if (wl1 > 0 && wl2 > 0) compat += (Math.min(wl1, wl2) / Math.max(wl1, wl2)) * 5;

        const ft1 = stats.firstTexter[s1] || 0, ft2 = stats.firstTexter[s2] || 0;
        if (ft1 + ft2 > 0) compat += (Math.min(ft1, ft2) / Math.max(ft1, ft2)) * 5;

        const e1 = stats.emojiDensity[s1] / (c1 || 1), e2 = stats.emojiDensity[s2] / (c2 || 1);
        if (e1 > 0 && e2 > 0) compat += (Math.min(e1, e2) / Math.max(e1, e2)) * 5;

        const days1 = new Set(Object.keys(senderDailyCounts[s1])), days2 = new Set(Object.keys(senderDailyCounts[s2]));
        let overlap = 0; days1.forEach(d => { if (days2.has(d)) overlap++; });
        compat += (Math.max(days1.size, days2.size) > 0 ? overlap / Math.max(days1.size, days2.size) : 0) * 10;

        stats.compatibilityScore = Math.max(0, Math.min(100, Math.round(compat)));
    }

    // === BATCH 3 BONUSES (F87-F92) ===
    senders.forEach(s => {
        const count = stats.senders[s].count || 1;
        stats.questionRate[s] = ((stats.questionMaster[s] / count) * 100).toFixed(1);
        stats.lateNightRate[s] = ((stats.nightOwl[s] / count) * 100).toFixed(1);
        stats.emojiRichness[s] = ((stats.emojiDiversity[s].size / count) * 100).toFixed(1);
        stats.burstRate[s] = ((stats.burstCount[s] / count) * 100).toFixed(1);
    });

    stats.activeWeeks = Object.keys(weeklyMsgCounts).length;

    // Symmetry Score (0-100)
    if (senders.length >= 2) {
        const counts = senders.map(s => stats.senders[s].count);
        const minC = Math.min(...counts), maxC = Math.max(...counts);
        stats.symmetryScore = maxC > 0 ? Math.round((minC / maxC) * 100) : 0;
    }

    // Sync Ratio
    let sync = 100;
    if (senders.length >= 2) {
        const s1 = senders[0], s2 = senders[1];
        sync -= Math.abs((stats.senders[s1].words / (stats.senders[s1].count || 1)) - (stats.senders[s2].words / (stats.senders[s2].count || 1))) * 5;
        sync -= Math.abs((stats.emojiDensity[s1] / (stats.senders[s1].count || 1)) - (stats.emojiDensity[s2] / (stats.senders[s2].count || 1))) * 50;
    }
    stats.syncRatio = Math.max(0, Math.min(100, Math.floor(sync)));

    // === RESPONSE TIME BY PERIOD: compute averages ===
    senders.forEach(s => {
        ['morning', 'afternoon', 'evening', 'night'].forEach(period => {
            const p = stats.responseTimeByPeriod[s][period];
            p.avg = p.count > 0 ? Math.round((p.total / p.count) / 60000) : 0; // in minutes
        });
    });

    // Sort outputs
    const sortedWords = Object.entries(stats.topWords).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([word, count]) => ({ word, count }));
    const sortedSenders = Object.entries(stats.senders).sort((a, b) => b[1].count - a[1].count).map(([name, s]) => ({ name, ...s }));
    const sortedMonthly = Object.entries(stats.monthlyActivity).sort((a, b) => a[0].localeCompare(b[0])).map(([month, count]) => ({ month, count }));
    const sortedBigrams = Object.entries(stats.topBigrams).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([phrase, count]) => ({ phrase, count }));

    return {
        ...stats,
        topWords: sortedWords,
        senders: sortedSenders,
        uniqueSenders: senders,
        monthlyTimeline: sortedMonthly,
        topBigrams: sortedBigrams
    };
}
