const activityService = require("../services/activity.service");

const show = async (req, res) => {
  const lastUpdates = await activityService.getLastUpdateByCategory();
  res.render("dashboard/home", { lastUpdates });
};

module.exports = { show };
