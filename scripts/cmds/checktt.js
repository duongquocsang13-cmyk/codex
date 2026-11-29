
module.exports = {
	config: {
		name: "checktt",
		version: "3.0",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Thống kê số tin nhắn trong ngày của thành viên",
			en: "Check daily message statistics"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Xem số tin nhắn của bản thân hôm nay"
				+ "\n{pn} all: Xem thống kê tất cả thành viên",
			en: "{pn}: Check your messages today"
				+ "\n{pn} all: Check all members' messages"
		}
	},

	onStart: async function ({
		args,
		threadsData,
		message,
		event,
		api
	}) {
		const { threadID, senderID } = event;

		// Ngày Việt Nam UTC+7
		const today = new Date(Date.now() + 7 * 3600000)
			.toISOString().slice(0, 10);

		// Lấy dữ liệu thành viên giống lệnh count gốc
		const members = await threadsData.get(threadID, "members");

		const usersInGroup = (
			await api.getThreadInfo(threadID)
		).participantIDs.map(String);

		// Lấy thống kê của từng UID
		let arraySort = [];

		for (const user of members) {
			if (!usersInGroup.includes(String(user.userID)))
				continue;

			const count = user.dailyDate === today
				? (user.dailyCount || 0)
				: 0;

			arraySort.push({
				name: user.name || `UID: ${user.userID}`,
				count: count,
				uid: String(user.userID)
			});
		}

		// Sắp xếp từ cao xuống thấp
		arraySort.sort((a, b) => b.count - a.count);

		let stt = 1;
		arraySort.forEach(item => item.stt = stt++);

		// Xem thống kê bản thân
		if (!args[0]) {
			const findUser = arraySort.find(
				item => item.uid === String(senderID)
			);

			const count = findUser ? findUser.count : 0;

			return message.reply(
				`📊 THỐNG KÊ TIN NHẮN HÔM NAY\n\n` +
				`👤 Thành viên: ${findUser?.name || "Bạn"}\n` +
				`🆔 UID: ${senderID}\n` +
				`💬 Số tin nhắn: ${count}\n` +
				`📅 Ngày: ${today}`
			);
		}

		// Xem toàn bộ thành viên
		if (args[0].toLowerCase() === "all") {
			const ranking = arraySort.filter(
				item => item.count > 0
			);

			const total = ranking.reduce(
				(sum, item) => sum + item.count,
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

			for (const item of ranking) {
				const medal = item.stt === 1 ? "🥇"
					: item.stt === 2 ? "🥈"
					: item.stt === 3 ? "🥉"
					: "👤";

				msg += `${medal} ${item.stt}. ${item.name}: ${item.count} tin nhắn\n`;
			}

			msg += `\n━━━━━━━━━━━━━━\n`;
			msg += `📨 TỔNG TIN NHẮN: ${total}`;
			msg += `\n👥 Số thành viên đã nhắn: ${ranking.length}`;

			// Chia trang nếu tin nhắn quá dài
			if (msg.length > 19000) {
				const splitPage = global.utils.splitPage(
					ranking,
					40
				);

				let page = 1;
				let pageData = splitPage.allPage[page - 1];

				let pageMsg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n\n";

				for (const item of pageData) {
					const medal = item.stt <= 3
						? ["🥇", "🥈", "🥉"][item.stt - 1]
						: "👤";

					pageMsg += `${medal} ${item.stt}. ${item.name}: ${item.count} tin nhắn\n`;
				}

				pageMsg += `\n📄 Trang ${page}/${splitPage.totalPage}`;
				pageMsg += `\n📨 Tổng tin nhắn: ${total}`;
				pageMsg += "\nTrả lời tin nhắn bằng số trang để xem tiếp.";

				return message.reply(pageMsg, (err, info) => {
					if (err)
						return message.err(err);

					global.GoatBot.onReply.set(info.messageID, {
						commandName: "checktt",
						messageID: info.messageID,
						splitPage,
						total,
						author: senderID
					});
				});
			}

			return message.reply(msg);
		}
	},

	onReply: async function ({
		message,
		event,
		Reply
	}) {
		const { senderID, body } = event;
		const { author, splitPage, total } = Reply;

		if (String(author) !== String(senderID))
			return;

		const page = parseInt(body);

		if (
			isNaN(page) ||
			page < 1 ||
			page > splitPage.totalPage
		) {
			return message.reply("❌ Số trang không hợp lệ.");
		}

		const arraySort = splitPage.allPage[page - 1];

		let msg = "📊 THỐNG KÊ TIN NHẮN HÔM NAY\n\n";

		for (const item of arraySort) {
			const medal = item.stt <= 3
				? ["🥇", "🥈", "🥉"][item.stt - 1]
				: "👤";

			msg += `${medal} ${item.stt}. ${item.name}: ${item.count} tin nhắn\n`;
		}

		msg += `\n📄 Trang ${page}/${splitPage.totalPage}`;
		msg += `\n📨 Tổng tin nhắn: ${total}`;
		msg += "\nTrả lời bằng số trang để xem tiếp.";

		return message.reply(msg, (err, info) => {
			if (err)
				return message.err(err);

			message.unsend(Reply.messageID);

			global.GoatBot.onReply.set(info.messageID, {
				commandName: "checktt",
				messageID: info.messageID,
				splitPage,
				total,
				author: senderID
			});
		});
	},

	onChat: async function ({
		usersData,
		threadsData,
		event
	}) {
		const { senderID, threadID } = event;

		const today = new Date(Date.now() + 7 * 3600000)
			.toISOString().slice(0, 10);

		// GIỮ NGUYÊN CÁCH LẤY DỮ LIỆU CỦA COUNT GỐC
		const members = await threadsData.get(threadID, "members");

		const findMember = members.find(
			user => String(user.userID) === String(senderID)
		);

		if (!findMember) {
			members.push({
				userID: senderID,
				name: await usersData.getName(senderID),
				nickname: null,
				inGroup: true,
				count: 1,
				dailyCount: 1,
				dailyDate: today
			});
		}
		else {
			// Giữ nguyên bộ đếm tổng của count gốc
			findMember.count += 1;

			// Nếu là ngày mới thì bắt đầu lại từ 1
			if (findMember.dailyDate !== today) {
				findMember.dailyDate = today;
				findMember.dailyCount = 1;
			}
			else {
				findMember.dailyCount =
					(findMember.dailyCount || 0) + 1;
			}
		}

		// GIỮ NGUYÊN CÁCH LƯU DỮ LIỆU CỦA COUNT GỐC
		await threadsData.set(threadID, members, "members");
	}
};
