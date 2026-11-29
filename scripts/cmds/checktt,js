module.exports = {
	config: {
		name: "checktt",
		version: "1.0",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Kiểm tra số tin nhắn trong ngày",
			en: "Check daily message counts"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Kiểm tra số tin nhắn của bản thân hôm nay"
				+ "\n{pn} all: Kiểm tra số tin nhắn của tất cả thành viên",
			en: "{pn}: Check your messages today"
				+ "\n{pn} all: Check everyone's messages today"
		}
	},

	langs: {
		vi: {
			yourResult: "📊 Hôm nay bạn đã gửi %1 tin nhắn trong nhóm này.",
			title: "📊 THỐNG KÊ TIN NHẮN HÔM NAY",
			total: "📨 Tổng số tin nhắn của nhóm: %1",
			empty: "Chưa có tin nhắn nào hôm nay.",
			date: "📅 Ngày: %1",
			rank: "🏆 BẢNG XẾP HẠNG TIN NHẮN"
		},
		en: {
			yourResult: "📊 You have sent %1 messages in this group today.",
			title: "📊 TODAY'S MESSAGE STATISTICS",
			total: "📨 Total group messages: %1",
			empty: "No messages today.",
			date: "📅 Date: %1",
			rank: "🏆 MESSAGE RANKING"
		}
	},

	// Lấy ngày theo múi giờ Việt Nam UTC+7
	getDate: function () {
		const now = new Date();
		const vietnamTime = new Date(
			now.getTime() + 7 * 60 * 60 * 1000
		);
		return vietnamTime.toISOString().slice(0, 10);
	},

	onStart: async function ({
		args,
		threadsData,
		event,
		message,
		getLang
	}) {
		const { threadID, senderID } = event;
		const today = this.getDate();

		const threadData = await threadsData.get(threadID);
		const members = threadData.members || [];

		// Lấy dữ liệu thống kê trong ngày
		const dailyData = threadData.checktt || {
			date: today,
			members: {}
		};

		// Nếu sang ngày mới thì reset dữ liệu
		if (dailyData.date !== today) {
			dailyData.date = today;
			dailyData.members = {};
			await threadsData.set(
				threadID,
				dailyData,
				"checktt"
			);
		}

		const users = Object.entries(dailyData.members)
			.map(([uid, count]) => ({
				uid,
				count
			}));

		const myCount = dailyData.members[senderID] || 0;

		// Check bản thân
		if (!args[0] || args[0].toLowerCase() !== "all") {
			return message.reply(
				getLang("yourResult", myCount)
			);
		}

		// Lấy danh sách thành viên hiện tại
		const participantIDs = (
			await global.GoatBot.api.getThreadInfo(threadID)
		).participantIDs;

		const ranking = users
			.filter(user => participantIDs.includes(user.uid))
			.sort((a, b) => b.count - a.count);

		if (ranking.length === 0) {
			return message.reply(getLang("empty"));
		}

		const total = ranking.reduce(
			(sum, user) => sum + user.count,
			0
		);

		let msg = "";
		msg += getLang("title") + "\n";
		msg += getLang("date", today) + "\n\n";
		msg += getLang("rank") + "\n";

		for (let i = 0; i < ranking.length; i++) {
			const user = ranking[i];

			let name = members.find(
				member => member.userID == user.uid
			)?.name;

			if (!name) {
				name = `UID: ${user.uid}`;
			}

			const medal = [
				"🥇",
				"🥈",
				"🥉"
			][i] || "👤";

			msg += `${medal} ${i + 1}. ${name}: ${user.count} tin nhắn\n`;
		}

		msg += "\n" + getLang("total", total);

		return message.reply(msg);
	},

	onChat: async function ({
		threadsData,
		event
	}) {
		const { senderID, threadID } = event;

		const today = this.getDate();

		const dailyData = await threadsData.get(
			threadID,
			"checktt"
		) || {
			date: today,
			members: {}
		};

		// Reset khi sang ngày mới
		if (dailyData.date !== today) {
			dailyData.date = today;
			dailyData.members = {};
		}

		// Tăng số tin nhắn
		dailyData.members[senderID] =
			(dailyData.members[senderID] || 0) + 1;

		await threadsData.set(
			threadID,
			dailyData,
			"checktt"
		);
	}
};
