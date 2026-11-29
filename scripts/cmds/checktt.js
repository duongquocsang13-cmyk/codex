module.exports = {
	config: {
		name: "checktt",
		version: "5.0",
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
				+ "\n{pn} all: Xem thống kê tất cả thành viên"
		}
	},

	// Chuyển timestamp sang ngày Việt Nam UTC+7
	getVietnamDate: function (timestamp) {
		const date = new Date(Number(timestamp));

		if (isNaN(date.getTime()))
			return null;

		return new Date(date.getTime() + 7 * 3600000)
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

		const today = module.exports.getVietnamDate(Date.now());

		// Lấy dữ liệu thống kê riêng
		let data = await threadsData.get(threadID, "checktt");

		if (!data || data.date !== today) {
			data = {
				date: today,
				members: {}
			};

			await threadsData.set(threadID, data, "checktt");
		}

		const counts = data.members || {};

		// Lấy tên thành viên từ dữ liệu gốc của GoatBot
		const members = await threadsData.get(threadID, "members");

		// Kiểm tra UID của người dùng
		if (!args[0]) {
			const myCount = counts[String(senderID)]?.count || 0;

			const myName = members.find(
				user => String(user.userID) === String(senderID)
			)?.name || "Bạn";

			return message.reply(
				`📊 THỐNG KÊ TIN NHẮN HÔM NAY\n\n` +
				`👤 Thành viên: ${myName}\n` +
				`💬 Tin nhắn hôm nay: ${myCount}\n` +
				`📅 Ngày: ${today}`
			);
		}

		if (args[0].toLowerCase() !== "all")
			return;

		const threadInfo = await api.getThreadInfo(threadID);

		const participantIDs = threadInfo.participantIDs.map(String);

		let ranking = [];

		for (const uid of participantIDs) {
			const count = counts[uid]?.count || 0;

			if (count <= 0)
				continue;

			const member = members.find(
				user => String(user.userID) === uid
			);

			ranking.push({
				name: member?.name || counts[uid]?.name || "Thành viên",
				count
			});
		}

		ranking.sort((a, b) => b.count - a.count);

		const total = ranking.reduce(
			(sum, user) => sum + user.count,
			0
		);

		if (ranking.length === 0) {
			return message.reply(
				"📊 Hôm nay chưa có tin nhắn nào được ghi nhận."
			);
		}

		let msg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n";
		msg += `📅 Ngày: ${today}\n\n`;
		msg += "🏆 BẢNG XẾP HẠNG\n\n";

		ranking.forEach((user, index) => {
			const medal = index === 0 ? "🥇"
				: index === 1 ? "🥈"
				: index === 2 ? "🥉"
				: "👤";

			msg += `${medal} ${index + 1}. ${user.name}: ${user.count} tin nhắn\n`;
		});

		msg += "\n━━━━━━━━━━━━━━━━\n";
		msg += `📨 TỔNG TIN NHẮN TOÀN NHÓM: ${total}`;
		msg += `\n👥 Thành viên đã nhắn: ${ranking.length}`;

		return message.reply(msg);
	},

	onChat: async function ({
		usersData,
		threadsData,
		event
	}) {
		const { senderID, threadID, timestamp } = event;

		if (!senderID || !threadID || !timestamp)
			return;

		// Lấy ngày trực tiếp từ timestamp Facebook
		const today = module.exports.getVietnamDate(timestamp);

		if (!today)
			return;

		// Đọc dữ liệu thống kê
		let data = await threadsData.get(threadID, "checktt");

		// Khởi tạo dữ liệu nếu chưa có hoặc đã sang ngày mới
		if (!data || data.date !== today) {
			data = {
				date: today,
				members: {}
			};
		}

		const uid = String(senderID);

		// Tạo thành viên mới nếu chưa tồn tại
		if (!data.members[uid]) {
			data.members[uid] = {
				count: 0,
				name: await usersData.getName(senderID)
			};
		}

		// Tăng số tin nhắn
		data.members[uid].count += 1;

		// Lưu dữ liệu
		await threadsData.set(
			threadID,
			data,
			"checktt"
		);
	}
};
