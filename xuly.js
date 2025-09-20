let globalData = [];

d3.csv("data.csv").then(function(data) {
  data.forEach(d => {
    d["Thời gian tạo đơn"] = new Date(d["Thời gian tạo đơn"]);
    d["Nhóm hàng"] = `[${d["Mã nhóm hàng"]}] ${d["Tên nhóm hàng"]}`;
    d["Mặt hàng"]  = `[${d["Mã mặt hàng"]}] ${d["Tên mặt hàng"]}`;
    d["Thành tiền"] = +d["Thành tiền"];
  });

  globalData = data;
});
