module.exports = {
	config: {
		name: "checktt",
		version: "1.0",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Kiểm tra số tin nhắn trong ngày",
			en: "Check daily messages"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Xem số tin nhắn của bản thân hôm nay"
				+ "\n{pn} all: Xem số tin nhắn của tất cả thành viên",
			en: "{pn}: Check your daily messages"
				+ "\n{pn} all: Check all members' messages"
		}
	},

	// Lấy ngày Việt Nam
	getToday: function () {
		return new Date(Date.now() + 7 * 60 * 60 * 1000)
			.toISOString().slice(0, 10);
	},

	onStart: async function ({
		args,
		threadsData,
		message,
		event,
		api,
		getLang
	}) {
		const { threadID, senderID } = event;
		const today = new Date(Date.now() + 7 * 3600000)
			.toISOString().slice(0, 10);

		const data = await threadsData.get(threadID, "checktt") || {
			date: today,
			members: {}
		};

		if (data.date !== today) {
			data.date = today;
			data.members = {};
			await threadsData.set(threadID, data, "checktt");
		}

		const counts = data.members || {};
		const myCount = counts[senderID] || 0;

		if (!args[0] || args[0].toLowerCase() !== "all") {
			return message.reply(
				`📊 Hôm nay bạn đã gửi ${myCount} tin nhắn trong nhóm này.`
			);
		}

		const threadInfo = await api.getThreadInfo(threadID);
		const members = threadInfo.participantIDs || [];

		const ranking = members
			.map(uid => ({
				uid,
				count: counts[uid] || 0
			}))
			.sort((a, b) => b.count - a.count);

		const total = ranking.reduce(
			(sum, item) => sum + item.count, 0
		);

		if (total === 0)
			return message.reply("Hôm nay chưa có tin nhắn nào.");

		const memberData = await threadsData.get(threadID, "members");

		let msg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n";
		msg += `📅 Ngày: ${today}\n\n`;
		msg += "🏆 BẢNG XẾP HẠNG\n";

		for (let i = 0; i < ranking.length; i++) {
			const item = ranking[i];

			if (item.count === 0)
				continue;

			const member = memberData.find(
				u => u.userID == item.uid
			);

			const name = member?.name || `UID: ${item.uid}`;
			const medal = ["🥇", "🥈", "🥉"][i] || "👤";

			msg += `${medal} ${i + 1}. ${name}: ${item.count} tin nhắn\n`;
		}

		msg += `\n📨 TỔNG TIN NHẮN TOÀN NHÓM: ${total}`;

		return message.reply(msg);
	},

	onChat: async function ({
		threadsData,
		event
	}) {
		const { senderID, threadID } = event;

		const today = new Date(Date.now() + 7 * 3600000)
			.toISOString().slice(0, 10);

		const data = await threadsData.get(threadID, "checktt") || {
			date: today,
			members: {}
		};

		if (data.date !== today) {
			data.date = today;
			data.members = {};
		}

		data.members[senderID] =
			(data.members[senderID] || 0) + 1;

		await threadsData.set(threadID, data, "checktt");
	}
};
