module.exports = {
	config: {
		name: "checktt",
		version: "2.0",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Thống kê tin nhắn hằng ngày",
			en: "Daily message statistics"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Xem số tin nhắn của bản thân hôm nay"
				+ "\n{pn} all: Xem thống kê tin nhắn tất cả thành viên",
			en: "{pn}: Check your messages today"
				+ "\n{pn} all: Check all members' messages"
		}
	},

	// Ngày theo giờ Việt Nam UTC+7
	getToday: () => {
		return new Date(Date.now() + 7 * 3600000)
			.toISOString().slice(0, 10);
	},

	onStart: async function ({
		args,
		threadsData,
		message,
		event,
		api
	}) {
		const { threadID, senderID } = event;
		const today = module.exports.getToday();

		const threadData = await threadsData.get(threadID);
		let checktt = threadData.checktt || {
			date: today,
			members: {}
		};

		// Reset dữ liệu nếu sang ngày mới
		if (checktt.date !== today) {
			checktt = {
				date: today,
				members: {}
			};

			await threadsData.set(
				threadID,
				checktt,
				"checktt"
			);
		}

		const counts = checktt.members || {};
		const myCount = counts[senderID] || 0;

		// Kiểm tra bản thân
		if (!args[0] || args[0].toLowerCase() !== "all") {
			return message.reply(
				`📊 Hôm nay bạn đã gửi ${myCount} tin nhắn trong nhóm này.`
			);
		}

		// Lấy danh sách UID thành viên
		const threadInfo = await api.getThreadInfo(threadID);
		const participantIDs = threadInfo.participantIDs || [];

		const ranking = participantIDs.map(uid => ({
			uid: uid,
			count: counts[uid] || 0
		}));

		ranking.sort((a, b) => b.count - a.count);

		const total = ranking.reduce(
			(sum, item) => sum + item.count,
			0
		);

		if (total === 0) {
			return message.reply(
				"📊 Hôm nay chưa có tin nhắn nào được ghi nhận."
			);
		}

		const members = threadData.members || [];

		let msg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n";
		msg += `📅 Ngày: ${today}\n\n`;
		msg += "🏆 BẢNG XẾP HẠNG\n\n";

		let rank = 0;

		for (const item of ranking) {
			if (item.count <= 0)
				continue;

			rank++;

			const user = members.find(
				u => String(u.userID) === String(item.uid)
			);

			const name = user?.name || `UID: ${item.uid}`;

			const medal = rank === 1 ? "🥇"
				: rank === 2 ? "🥈"
				: rank === 3 ? "🥉" : "👤";

			msg += `${medal} ${rank}. ${name}: ${item.count} tin nhắn\n`;
		}

		msg += `\n📨 TỔNG TIN NHẮN TOÀN NHÓM: ${total}`;

		return message.reply(msg);
	},

	onChat: async function ({
		threadsData,
		event
	}) {
		const { senderID, threadID } = event;

		if (!senderID || !threadID)
			return;

		const today = module.exports.getToday();

		const threadData = await threadsData.get(threadID);

		let checktt = threadData.checktt || {
			date: today,
			members: {}
		};

		// Sang ngày mới tự động xóa thống kê cũ
		if (checktt.date !== today) {
			checktt = {
				date: today,
				members: {}
			};
		}

		// Lưu theo UID Facebook
		const uid = String(senderID);

		checktt.members[uid] =
			(checktt.members[uid] || 0) + 1;

		await threadsData.set(
			threadID,
			checktt,
			"checktt"
		);
	}
};
