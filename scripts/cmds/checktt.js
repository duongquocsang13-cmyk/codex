
module.exports = {
	config: {
		name: "checktt",
		version: "4.0",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Thống kê tin nhắn hằng ngày",
			en: "Daily message statistics"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Xem tin nhắn của bản thân hôm nay"
				+ "\n{pn} all: Xem thống kê toàn nhóm"
		}
	},

	// Chuyển timestamp thành ngày Việt Nam
	getVietnamDate: function (timestamp) {
		const date = new Date(Number(timestamp));

		if (isNaN(date.getTime()))
			return null;

		return new Date(date.getTime() + 7 * 3600000)
			.toISOString()
			.slice(0, 10);
	},

	onStart: async function ({
		args,
		threadsData,
		message,
		event,
		api
	}) {
		const { threadID, senderID } = event;

		const today = this.getVietnamDate(Date.now());

		const members = await threadsData.get(
			threadID,
			"members"
		);

		const participantIDs = (
			await api.getThreadInfo(threadID)
		).participantIDs.map(String);

		const ranking = [];

		for (const user of members) {
			if (!participantIDs.includes(String(user.userID)))
				continue;

			const count = user.dailyDate === today
				? Number(user.dailyCount || 0)
				: 0;

			ranking.push({
				uid: String(user.userID),
				name: user.name || "Thành viên",
				count
			});
		}

		ranking.sort((a, b) => b.count - a.count);

		const myUser = ranking.find(
			user => user.uid === String(senderID)
		);

		if (!args[0]) {
			return message.reply(
				`📊 THỐNG KÊ TIN NHẮN HÔM NAY\n\n` +
				`👤 ${myUser?.name || "Bạn"}\n` +
				`💬 Số tin nhắn: ${myUser?.count || 0}\n` +
				`📅 Ngày: ${today}`
			);
		}

		if (args[0].toLowerCase() !== "all")
			return;

		const activeMembers = ranking.filter(
			user => user.count > 0
		);

		const total = activeMembers.reduce(
			(sum, user) => sum + user.count,
			0
		);

		if (total === 0) {
			return message.reply(
				"📊 Chưa có tin nhắn nào được ghi nhận hôm nay."
			);
		}

		let msg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n";
		msg += `📅 Ngày: ${today}\n\n`;
		msg += "🏆 BẢNG XẾP HẠNG\n\n";

		activeMembers.forEach((user, index) => {
			const medal = index === 0 ? "🥇"
				: index === 1 ? "🥈"
				: index === 2 ? "🥉"
				: "👤";

			msg += `${medal} ${index + 1}. ${user.name}: ${user.count} tin nhắn\n`;
		});

		msg += `\n📨 TỔNG TIN NHẮN: ${total}`;

		return message.reply(msg);
	},

	onChat: async function ({
		threadsData,
		event
	}) {
		const { senderID, threadID, timestamp } = event;

		if (!senderID || !threadID || !timestamp)
			return;

		// Facebook event timestamp thường là milliseconds
		const today = module.exports.getVietnamDate(timestamp);

		if (!today)
			return;

		const members = await threadsData.get(
			threadID,
			"members"
		);

		const findMember = members.find(
			user => String(user.userID) === String(senderID)
		);

		if (!findMember)
			return;

		// Reset số tin nhắn khi sang ngày mới
		if (findMember.dailyDate !== today) {
			findMember.dailyDate = today;
			findMember.dailyCount = 1;
		}
		else {
			findMember.dailyCount =
				Number(findMember.dailyCount || 0) + 1;
		}

		await threadsData.set(
			threadID,
			members,
			"members"
		);
	}
};
