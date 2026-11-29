const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "checktt.json");

const TIME_ZONE = "Asia/Ho_Chi_Minh";

function getVietnamDate(timestamp = Date.now()) {
	const date = new Date(timestamp);
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: TIME_ZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(date);
}

function loadData() {
	fs.ensureDirSync(DATA_DIR);

	if (!fs.existsSync(DATA_FILE))
		fs.writeJsonSync(DATA_FILE, {});

	return fs.readJsonSync(DATA_FILE);
}

function saveData(data) {
	fs.writeJsonSync(DATA_FILE, data, { spaces: 2 });
}

module.exports = {
	config: {
		name: "checktt",
		version: "1.0.0",
		author: "ChatGPT",
		countDown: 3,
		role: 0,
		description: {
			vi: "Thống kê tin nhắn trong ngày",
			en: "Daily message statistics"
		},
		category: "box chat",
		guide: {
			vi: "{pn}: Xem số tin nhắn của bạn hôm nay\n{pn} all: Xem bảng xếp hạng cả nhóm",
			en: "{pn}: View your messages today\n{pn} all: View group ranking"
		}
	},

	onChat: async function ({ event, usersData }) {
		if (!event || !event.threadID || !event.senderID)
			return;

		const { threadID, senderID } = event;

		// Chỉ đếm tin nhắn có timestamp hợp lệ
		const timestamp = Number(event.timestamp) || Date.now();

		const today = getVietnamDate(timestamp);

		const data = loadData();

		if (!data[threadID])
			data[threadID] = {};

		if (!data[threadID][today])
			data[threadID][today] = {
				total: 0,
				users: {}
			};

		const daily = data[threadID][today];

		if (!daily.users[senderID]) {
			daily.users[senderID] = {
				count: 0,
				name: await usersData.getName(senderID)
			};
		}

		daily.users[senderID].count++;
		daily.users[senderID].name =
			await usersData.getName(senderID);

		daily.total++;

		saveData(data);
	},

	onStart: async function ({ args, event, message }) {
		const { threadID, senderID } = event;
		const today = getVietnamDate();

		const data = loadData();
		const daily = data[threadID]?.[today] || {
			total: 0,
			users: {}
		};

		const users = Object.entries(daily.users)
			.map(([uid, user]) => ({
				uid,
				name: user.name || "Thành viên",
				count: user.count
			}))
			.sort((a, b) => b.count - a.count);

		if (args[0]?.toLowerCase() === "all") {
			let msg = `📊 THỐNG KÊ TIN NHẮN HÔM NAY\n`;
			msg += `📅 Ngày: ${today}\n`;
			msg += `💬 Tổng tin nhắn: ${daily.total}\n`;
			msg += `━━━━━━━━━━━━━━`;

			if (users.length === 0)
				msg += `\nChưa có tin nhắn nào được ghi nhận.`;

			users.forEach((user, index) => {
				msg += `\n${index + 1}. ${user.name}: ${user.count} tin`;
			});

			return message.reply(msg);
		}

		const me = users.find(user => user.uid === senderID);

		if (!me)
			return message.reply(
				`📊 Hôm nay bạn chưa có tin nhắn nào được ghi nhận.\nTổng tin nhắn nhóm: ${daily.total}`
			);

		const rank = users.findIndex(user => user.uid === senderID) + 1;

		return message.reply(
			`📊 THỐNG KÊ CỦA BẠN HÔM NAY\n` +
			`👤 ${me.name}\n` +
			`💬 Tin nhắn: ${me.count}\n` +
			`🏆 Xếp hạng: ${rank}/${users.length}\n` +
			`👥 Tổng tin nhắn nhóm: ${daily.total}\n` +
			`📅 Ngày: ${today}`
		);
	}
};
