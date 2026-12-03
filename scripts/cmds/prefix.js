"use strict";

const { config } = global.GoatBot;

if (!global.prefixHandled) global.prefixHandled = new Set();

function isHandled(event) {
    const key = `${event.threadID}_${event.messageID}`;

    if (global.prefixHandled.has(key)) return true;

    global.prefixHandled.add(key);
    setTimeout(() => global.prefixHandled.delete(key), 10000);

    return false;
}

function getUptime() {
    const uptime = process.uptime();
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);

    let result = "";

    if (days) result += `${days}d `;
    if (hours) result += `${hours}h `;
    if (minutes) result += `${minutes}m `;

    return result + `${seconds}s`;
}

function getPrefixInfo(threadPrefix) {
    const systemPrefix = config.prefix || "!";
    const groupPrefix = threadPrefix || systemPrefix;

    return [
        "┌──[ SEXY LUXY69🥵💋 ]",
        "│",
        `├─ SYSTEM_PREFIX : ${systemPrefix}`,
        `├─ GROUP_PREFIX  : ${groupPrefix}`,
        "├─ ADMIN         : Freeza San",
        `├─ UPTIME        : ${getUptime()}`,
        "└─ STATUS        : ONLINE",
        "└──────────────────"
    ].join("\n");
}

module.exports = {
    config: {
        name: "prefix",
        aliases: ["pfx", "pref"],
        version: "4.2.0",
        author: "Toshiro Editz",
        countDown: 5,
        role: 0,
        category: "system",
        shortDescription: {
            en: "Show or change bot prefix"
        },
        longDescription: {
            en: "Display prefix information or change the group prefix"
        },
        guide: {
            en: "{pn}\n{pn} <new prefix>"
        }
    },

    onStart: async function ({ api, event, args, threadsData }) {
        const threadID = event.threadID;

        if (args[0]) {
            const newPrefix = args[0];

            if (newPrefix.length > 5) {
                return api.sendMessage(
                    "Prefix cannot be longer than 5 characters.",
                    threadID,
                    undefined,
                    event.messageID
                );
            }

            let threadInfo;

            try {
                threadInfo = await api.getThreadInfo(threadID);
            } catch (err) {
                return api.sendMessage(
                    "Unable to fetch group information.",
                    threadID,
                    undefined,
                    event.messageID
                );
            }

            const admins = threadInfo.adminIDs || [];
            const isGroupAdmin = admins.some(
                admin => admin.id === event.senderID
            );

            const botAdmins = config.adminBot || [];
            const isBotAdmin = botAdmins.includes(event.senderID);

            if (!isGroupAdmin && !isBotAdmin) {
                return api.sendMessage(
                    "You need to be a group admin to change the prefix.",
                    threadID,
                    undefined,
                    event.messageID
                );
            }

            const currentPrefix =
                await threadsData.get(threadID, "data.prefix") ||
                config.prefix;

            const confirmText = [
                "PREFIX CHANGE CONFIRMATION",
                "",
                `Old Prefix: ${currentPrefix}`,
                `New Prefix: ${newPrefix}`,
                "",
                "React with 👍 to confirm."
            ].join("\n");

            const confirmMsg = await api.sendMessage(
                confirmText,
                threadID,
                undefined,
                event.messageID
            );

            if (!confirmMsg || !confirmMsg.messageID) return;

            if (!global.GoatBot.onReaction) {
                global.GoatBot.onReaction = [];
            }

            global.GoatBot.onReaction.push({
                name: "prefix",
                messageID: confirmMsg.messageID,
                author: event.senderID,
                newPrefix,
                threadID
            });

            return;
        }

        if (isHandled(event)) return;

        const threadPrefix = await threadsData.get(
            threadID,
            "data.prefix"
        );

        return api.sendMessage(
            {
                body: getPrefixInfo(threadPrefix)
            },
            threadID,
            undefined,
            event.messageID
        );
    },

    onChat: async function ({ api, event, threadsData }) {
        if (isHandled(event)) return;

        const body = (event.body || "").trim().toLowerCase();

        if (!["prefix", "prefix?", "pref", "pfx"].includes(body)) {
            return;
        }

        const threadPrefix = await threadsData.get(
            event.threadID,
            "data.prefix"
        );

        return api.sendMessage(
            {
                body: getPrefixInfo(threadPrefix)
            },
            event.threadID,
            undefined,
            event.messageID
        );
    },

    onReaction: async function ({ api, event, Reaction, threadsData }) {
        const data = Reaction;

        if (!data || data.name !== "prefix") return;
        if (event.userID !== data.author) return;
        if (event.threadID !== data.threadID) return;
        if (event.reaction !== "👍") return;

        try {
            await threadsData.set(
                data.threadID,
                data.newPrefix,
                "data.prefix"
            );

            await api.sendMessage(
                `Prefix successfully changed to: ${data.newPrefix}`,
                data.threadID
            );
        } catch (err) {
            await api.sendMessage(
                "Failed to update prefix.",
                data.threadID
            );
        }

        const index = global.GoatBot.onReaction.findIndex(
            item => item.messageID === data.messageID
        );

        if (index !== -1) {
            global.GoatBot.onReaction.splice(index, 1);
        }
    }
};
