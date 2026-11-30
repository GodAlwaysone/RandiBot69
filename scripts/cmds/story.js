"use strict";

const FONTS = ["headline", "classic", "casual", "fancy"];
const BACKGROUNDS = ["orange", "blue", "green", "modern"];
const REACTIONS = ["❤️", "👍", "🤗", "😆", "😡", "😢", "😮"];

module.exports = {
	config: {
		name: "story",
		aliases: [],
		version: "1.0.0",
		author: "Toshiro Editz",
		countDown: 10,
		role: 2,
		description: {
			en: "Create, react to, or reply to stories."
		},
		category: "tools",
		guide: {
			en:
				"{pn} status" +
				"\n{pn} create <text> [| font | background]" +
				"\n{pn} react <storyID/url> <emoji>" +
				"\n{pn} msg <storyID/url> <text>" +
				"\n\nFonts: " + FONTS.join(", ") +
				"\nBackgrounds: " + BACKGROUNDS.join(", ") +
				"\nReactions: " + REACTIONS.join(" ")
		}
	},

	onStart: async function ({ api, args, message }) {
		const sub = (args[0] || "").toLowerCase();

		if (["status", "check"].includes(sub)) {
			const story = api.story;

			if (!story) {
				return message.reply(
					"❌ api.story is unavailable.\nCheck whether the story API is installed and loaded correctly."
				);
			}

			const keys = Object.keys(story);

			return message.reply(
				"✅ api.story is available.\nFunctions: " +
				(keys.length ? keys.join(", ") : "No functions found")
			);
		}

		const story = api.story;

		if (!story || typeof story !== "object") {
			return message.reply(
				"❌ api.story is not loaded. Use 'story status' to check."
			);
		}

		try {
			if (sub === "create") {
				const raw = args.slice(1).join(" ").trim();

				if (!raw) {
					return message.reply(
						"⚠️ Please provide story text.\nExample: story create Hello world | fancy | green"
					);
				}

				const [text, font, bg] = raw.split("|").map(s => s.trim());

				if (!text) {
					return message.reply("⚠️ Story text cannot be empty.");
				}

				const fontName = (font || "classic").toLowerCase();
				const bgName = (bg || "blue").toLowerCase();

				if (font && !FONTS.includes(fontName)) {
					return message.reply(
						"⚠️ Invalid font. Available: " + FONTS.join(", ")
					);
				}

				if (bg && !BACKGROUNDS.includes(bgName)) {
					return message.reply(
						"⚠️ Invalid background. Available: " + BACKGROUNDS.join(", ")
					);
				}

				if (typeof story.create !== "function") {
					return message.reply("❌ api.story.create is unavailable.");
				}

				const res = await story.create(text, fontName, bgName);

				return message.reply(
					"✅ Story created successfully.\n" +
					"Story ID: " + (res?.storyID || "Unknown") + "\n" +
					"Font: " + fontName + " | Background: " + bgName
				);
			}

			if (sub === "react") {
				const target = args[1];
				const emoji = args[2];

				if (!target || !emoji) {
					return message.reply(
						"⚠️ Usage: story react <storyID/url> <emoji>"
					);
				}

				if (!REACTIONS.includes(emoji)) {
					return message.reply(
						"⚠️ Invalid reaction. Available: " + REACTIONS.join(" ")
					);
				}

				if (typeof story.react !== "function") {
					return message.reply("❌ api.story.react is unavailable.");
				}

				await story.react(target, emoji);

				return message.reply("✅ Reaction sent: " + emoji);
			}

			if (["msg", "reply"].includes(sub)) {
				const target = args[1];
				const text = args.slice(2).join(" ").trim();

				if (!target || !text) {
					return message.reply(
						"⚠️ Usage: story msg <storyID/url> <text>"
					);
				}

				if (typeof story.msg !== "function") {
					return message.reply("❌ api.story.msg is unavailable.");
				}

				await story.msg(target, text);

				return message.reply("✅ Story reply sent successfully.");
			}

			return message.SyntaxError();
		}
		catch (err) {
			return message.reply(
				"❌ Error:\n" +
				(err?.message || String(err)).slice(0, 900)
			);
		}
	}
};