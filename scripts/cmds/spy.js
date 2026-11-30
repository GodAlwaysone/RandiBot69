const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

function wrapText(ctx, text, maxWidth) {
	const lines = [];
	const rawLines = String(text).split("\n");

	for (const rawLine of rawLines) {
		const words = rawLine.split(" ");
		let currentLine = words[0] || "";

		for (let j = 1; j < words.length; j++) {
			const word = words[j];
			const testLine = currentLine + " " + word;

			if (ctx.measureText(testLine).width < maxWidth) {
				currentLine = testLine;
			} else {
				lines.push(currentLine);
				currentLine = word;
			}
		}

		lines.push(currentLine);
	}

	return lines;
}

module.exports = {
	config: {
		name: "spy",
		version: "5.2",
		author: "Toshiro Editz",
		countDown: 5,
		role: 0,
		shortDescription: {
			en: "Get user profile and economy stats Canvas card"
		},
		longDescription: {
			en: "Fetch user profile and bot economy details to render a profile card."
		},
		category: "info",
		guide: {
			en: "{pn} [mention / reply / UID / link]"
		}
	},

	onStart: async function ({
		api,
		event,
		args,
		message,
		usersData
	}) {
		let cachePath = null;
		let genMsg = null;

		try {
			let uid = event.senderID;

			if (event.messageReply) {
				uid = event.messageReply.senderID;
			}

			else if (
				event.mentions &&
				Object.keys(event.mentions).length > 0
			) {
				uid = Object.keys(event.mentions)[0];
			}

			else if (args[0]) {
				if (!isNaN(args[0])) {
					uid = args[0];
				}

				else if (args[0].includes("facebook.com/")) {
					const match = args[0].match(
						/(?:profile\.php\?id=|facebook\.com\/)(\d+)/
					);

					if (match) {
						uid = match[1];
					}

					else {
						const vanityMatch =
							args[0].match(
								/facebook\.com\/([^/?]+)/
							);

						if (vanityMatch) {
							try {
								const response =
									await axios.get(
										`https://www.facebook.com/${vanityMatch[1]}`,
										{
											timeout: 15000,
											headers: {
												"User-Agent":
													"Mozilla/5.0"
											}
										}
									);

								const uidMatch =
									response.data.match(
										/"userID":"(\d+)"/
									);

								if (uidMatch) {
									uid = uidMatch[1];
								}
							}

							catch {
								return message.reply(
									"❌ Could not extract UID from link."
								);
							}
						}
					}
				}
			}

			if (!uid || isNaN(uid)) {
				return message.reply(
					"❌ Invalid UID."
				);
			}

			genMsg = await message.reply(
				"✨ Generating profile card..."
			);

			const userInfoMap =
				await api.getUserInfoV2(uid);

			const userData =
				userInfoMap?.[uid] ||
				userInfoMap?.data?.[uid] ||
				userInfoMap?.data ||
				userInfoMap;

			if (!userData) {
				if (genMsg?.messageID) {
					await api
						.unsendMessage(genMsg.messageID)
						.catch(() => {});
				}

				return message.reply(
					"❌ Unable to fetch user information."
				);
			}

			let ecoData = {
				money: 0,
				exp: 0
			};

			try {
				ecoData =
					await usersData.get(uid) || {};
			}

			catch {}

			const balance =
				Number(ecoData.money) || 0;

			const xp =
				Number(ecoData.exp) || 0;

			const level =
				Math.floor(
					Math.sqrt(xp / 10)
				) || 1;

			let rank = "N/A";

			try {
				const allUsers =
					await usersData.getAll();

				allUsers.sort(
					(a, b) =>
						(b.exp || 0) -
						(a.exp || 0)
				);

				const userRankIndex =
					allUsers.findIndex(
						u =>
							String(u.userID) ===
							String(uid)
					);

				if (userRankIndex !== -1) {
					rank =
						`#${userRankIndex + 1}`;
				}
			}

			catch {
				rank = "N/A";
			}

			const name =
				userData.name ||
				`${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
				"N/A";

			const gender =
				userData.gender ||
				"N/A";

			const vanity =
				userData.vanity ||
				"N/A";

			const bio =
				userData.bio ||
				"No Bio Available";

			const coverPhoto =
				userData.coverPhoto ||
				null;

			const isFriend =
				Boolean(userData.isFriend);

			const isVerified =
				Boolean(userData.isVerified);

			const profilePicUrl =
				`https://graph.facebook.com/${uid}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

			const width = 850;
			const height = 850;

			const canvas =
				createCanvas(width, height);

			const ctx =
				canvas.getContext("2d");

			ctx.fillStyle =
				"#0d0f17";

			ctx.fillRect(
				0,
				0,
				width,
				height
			);

			const coverHeight = 260;

			if (coverPhoto) {
				try {
					const coverImg =
						await loadImage(
							coverPhoto
						);

					ctx.drawImage(
						coverImg,
						0,
						0,
						width,
						coverHeight
					);
				}

				catch {
					const grad =
						ctx.createLinearGradient(
							0,
							0,
							width,
							coverHeight
						);

					grad.addColorStop(
						0,
						"#1a1c2e"
					);

					grad.addColorStop(
						1,
						"#0d0f17"
					);

					ctx.fillStyle = grad;

					ctx.fillRect(
						0,
						0,
						width,
						coverHeight
					);
				}
			}

			else {
				const grad =
					ctx.createLinearGradient(
						0,
						0,
						width,
						coverHeight
					);

				grad.addColorStop(
					0,
					"#1a1c2e"
				);

				grad.addColorStop(
					1,
					"#0d0f17"
				);

				ctx.fillStyle = grad;

				ctx.fillRect(
					0,
					0,
					width,
					coverHeight
				);
			}

			const coverOverlay =
				ctx.createLinearGradient(
					0,
					0,
					0,
					coverHeight
				);

			coverOverlay.addColorStop(
				0,
				"rgba(13, 15, 23, 0.2)"
			);

			coverOverlay.addColorStop(
				1,
				"rgba(13, 15, 23, 1)"
			);

			ctx.fillStyle =
				coverOverlay;

			ctx.fillRect(
				0,
				0,
				width,
				coverHeight
			);

			const avatarRadius = 70;
			const avatarX = width / 2;
			const avatarY =
				coverHeight - 10;

			ctx.save();

			ctx.shadowColor =
				"#00f2fe";

			ctx.shadowBlur = 25;

			ctx.beginPath();

			ctx.arc(
				avatarX,
				avatarY,
				avatarRadius + 6,
				0,
				Math.PI * 2
			);

			ctx.fillStyle =
				"#00f2fe";

			ctx.fill();

			ctx.restore();

			const ringGrad =
				ctx.createLinearGradient(
					avatarX - 80,
					avatarY - 80,
					avatarX + 80,
					avatarY + 80
				);

			ringGrad.addColorStop(
				0,
				"#00f2fe"
			);

			ringGrad.addColorStop(
				1,
				"#4facfe"
			);

			ctx.beginPath();

			ctx.arc(
				avatarX,
				avatarY,
				avatarRadius + 6,
				0,
				Math.PI * 2
			);

			ctx.fillStyle =
				ringGrad;

			ctx.fill();

			ctx.save();

			ctx.beginPath();

			ctx.arc(
				avatarX,
				avatarY,
				avatarRadius,
				0,
				Math.PI * 2
			);

			ctx.closePath();

			ctx.clip();

			try {
				const profileImg =
					await loadImage(
						profilePicUrl
					);

				ctx.drawImage(
					profileImg,
					avatarX -
						avatarRadius,
					avatarY -
						avatarRadius,
					avatarRadius * 2,
					avatarRadius * 2
				);
			}

			catch {
				ctx.fillStyle =
					"#2a2e3d";

				ctx.fillRect(
					avatarX -
						avatarRadius,
					avatarY -
						avatarRadius,
					avatarRadius * 2,
					avatarRadius * 2
				);
			}

			ctx.restore();

			let currentY =
				avatarY +
				avatarRadius +
				30;

			ctx.textAlign =
				"center";

			ctx.font =
				"bold 28px sans-serif";

			ctx.fillStyle =
				"#00f2fe";

			const displayName =
				name +
				(isVerified ? " ✔" : "");

			ctx.fillText(
				displayName,
				width / 2,
				currentY
			);

			currentY += 25;

			ctx.font =
				"italic 15px sans-serif";

			ctx.fillStyle =
				"#00f2fe";

			const maxBioWidth =
				width - 160;

			const bioLines =
				wrapText(
					ctx,
					`"${bio}"`,
					maxBioWidth
				);

			bioLines.forEach(
				line => {
					ctx.fillText(
						line,
						width / 2,
						currentY
					);

					currentY += 22;
				}
			);

			currentY += 15;

			const detailsData = [
				{
					label: "🆔 USER ID",
					value: uid
				},
				{
					label: "👤 GENDER",
					value: gender
				},
				{
					label: "🔗 USERNAME",
					value: vanity
				},
				{
					label: "🤝 FRIENDSHIP",
					value: isFriend
						? "Friends"
						: "Not Friends"
				},
				{
					label: "💸 BALANCE",
					value:
						`$${balance.toLocaleString()}`
				},
				{
					label: "⚡ XP",
					value:
						`${xp.toLocaleString()} XP`
				},
				{
					label: "🎚 LEVEL",
					value:
						`Lvl ${level}`
				},
				{
					label: "🏅 RANK",
					value: rank
				}
			];

			const boxWidth = 340;
			const boxHeight = 70;
			const gapX = 30;
			const gapY = 15;

			const startX =
				(width -
					(boxWidth * 2 + gapX)) /
				2;

			detailsData.forEach(
				(item, index) => {
					const col =
						index % 2;

					const row =
						Math.floor(
							index / 2
						);

					const x =
						startX +
						col *
							(boxWidth +
								gapX);

					const y =
						currentY +
						row *
							(boxHeight +
								gapY);

					ctx.fillStyle =
						"rgba(0, 242, 254, 0.05)";

					ctx.beginPath();

					ctx.roundRect(
						x,
						y,
						boxWidth,
						boxHeight,
						14
					);

					ctx.fill();

					ctx.strokeStyle =
						"rgba(0, 242, 254, 0.2)";

					ctx.lineWidth = 1;

					ctx.stroke();

					ctx.textAlign =
						"left";

					ctx.font =
						"bold 12px sans-serif";

					ctx.fillStyle =
						"#00f2fe";

					ctx.fillText(
						item.label,
						x + 20,
						y + 26
					);

					ctx.font =
						"bold 16px sans-serif";

					ctx.fillStyle =
						"#00f2fe";

					let valText =
						String(item.value);

					if (
						ctx.measureText(
							valText
						).width >
						boxWidth - 40
					) {
						valText =
							valText.substring(
								0,
								22
							) + "...";
					}

					ctx.fillText(
						valText,
						x + 20,
						y + 52
					);
				}
			);

			const cacheFolder =
				path.join(
					__dirname,
					"cache"
				);

			await fs.ensureDir(
				cacheFolder
			);

			cachePath =
				path.join(
					cacheFolder,
					`spy_${uid}_${Date.now()}.png`
				);

			const buffer =
				canvas.toBuffer(
					"image/png"
				);

			await fs.writeFile(
				cachePath,
				buffer
			);

			if (genMsg?.messageID) {
				await api
					.unsendMessage(
						genMsg.messageID
					)
					.catch(() => {});
			}

			await message.reply({
				body:
					`✨ Profile Card Generated\n` +
					`👤 Name: ${name}\n` +
					`🆔 ID: ${uid}\n` +
					`💸 Balance: $${balance.toLocaleString()}\n` +
					`⚡ XP: ${xp.toLocaleString()}`,

				attachment:
					fs.createReadStream(
						cachePath
					)
			});

			setTimeout(
				async () => {
					try {
						if (
							cachePath &&
							await fs.pathExists(
								cachePath
							)
						) {
							await fs.remove(
								cachePath
							);
						}
					}

					catch {}
				},
				10000
			);
		}

		catch (error) {
			console.error(
				"[SPY ERROR]",
				error
			);

			if (genMsg?.messageID) {
				await api
					.unsendMessage(
						genMsg.messageID
					)
					.catch(() => {});
			}

			if (
				cachePath &&
				await fs.pathExists(
					cachePath
				)
			) {
				await fs.remove(
					cachePath
				).catch(() => {});
			}

			return message.reply(
				"❌ An error occurred while generating the profile card."
			);
		}
	}
};
