const { buildOverview } = require("../lib/data");

module.exports = (request, response) => {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.status(200).send(JSON.stringify(buildOverview(), null, 2));
};
