function drawChart3() {
  if (!globalData || !globalData.length) return;

  // Tạo cột "Tháng" từ "Thời gian tạo đơn"
  globalData.forEach(d => {
    let month = d["Thời gian tạo đơn"].getMonth() + 1; // 1-12
    d.Thang = month < 10 ? "Tháng 0" + month : "Tháng " + month;
  });

  // Tính tổng doanh số + số lượng theo Tháng
  let sumByMonth = d3.rollup(
    globalData,
    v => ({
      doanhSo: d3.sum(v, d => d["Thành tiền"]),
      soLuong: d3.sum(v, d => d["SL"])
    }),
    d => d.Thang
  );

  let dataset = Array.from(sumByMonth, ([thang, obj]) => ({
    thang,
    doanhSo: obj.doanhSo,
    soLuong: obj.soLuong
  }));

  // Sort theo tháng (chuỗi "Tháng 01" ... "Tháng 12")
  dataset.sort((a, b) => a.thang.localeCompare(b.thang));

  const width = 1200;
  const height = 500;
  const margin = { top: 50, right: 50, bottom: 70, left: 80 };

  d3.select("#chart3").selectAll("*").remove();

  const svg = d3.select("#chart3")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const x = d3.scaleBand()
    .domain(dataset.map(d => d.thang))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, d3.max(dataset, d => d.doanhSo)]).nice()
    .range([height - margin.bottom, margin.top]);

  const color = d3.scaleOrdinal(d3.schemeTableau10)
    .domain(dataset.map(d => d.thang));

  // Tooltip
  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("position", "absolute")
    .style("padding", "8px 12px")
    .style("background", "white")
    .style("border", "1px solid #ccc")
    .style("border-radius", "6px")
    .style("box-shadow", "0 2px 5px rgba(0,0,0,0.2)")
    .style("pointer-events", "none")
    .style("opacity", 0)
    .style("font-size", "16px");

  // Vẽ bar
  svg.selectAll("rect")
    .data(dataset)
    .join("rect")
    .attr("x", d => x(d.thang))
    .attr("y", d => y(d.doanhSo))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.doanhSo))
    .attr("fill", d => color(d.thang))
    .on("mouseover", function (event, d) {
      tooltip.transition().duration(200).style("opacity", 1);
      tooltip.html(`
        <b>${d.thang}</b><br/>
        Doanh thu bán: ${formatVND(d.doanhSo)}<br/>
        Số lượng bán: ${formatSKU(d.soLuong)}
      `);
    })
    .on("mousemove", function (event) {
      tooltip.style("left", (event.pageX + 15) + "px")
             .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", function () {
      tooltip.transition().duration(300).style("opacity", 0);
    });

  // Label trên bar (chỉ doanh số)
  svg.selectAll("text.label")
    .data(dataset)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x(d.thang) + x.bandwidth() / 2)
    .attr("y", d => y(d.doanhSo) - 5)
    .attr("text-anchor", "middle")
    .text(d => formatVND(d.doanhSo))
    .style("font-size", "12px");

  // Trục X
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .style("font-size", "12px");

  // Trục Y
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(10).tickFormat(d => formatShort(d)))
    .selectAll("text")
    .style("font-size", "12px");

  y.ticks(10).forEach(tick => {
    svg.append("line")
      .attr("x1", margin.left)
      .attr("x2", width - margin.right)
      .attr("y1", y(tick))
      .attr("y2", y(tick))
      .attr("stroke", "#ccc")
      .attr("stroke-dasharray", "3,3")
      .attr("stroke-width", 1);
  });
  // Tiêu đề
  svg.append("text")
    .attr("x", width/2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Doanh số bán hàng theo Tháng");

  // Format tiền
  function formatVND(value) {
    if (value >= 1e6) return (value/1e6).toLocaleString("vi-VN",{maximumFractionDigits:0}) + " triệu VND";
    if (value >= 1e3) return (value/1e3).toLocaleString("vi-VN",{maximumFractionDigits:0}) + " nghìn VND";
    return value + " VND";
  }

  // Format số lượng
  function formatSKU(value) {
    return value.toLocaleString("vi-VN") + " SKUS";
  }

  function formatShort(value) {
    if (value >= 1e6) return (value/1e6) + "M";
    if (value >= 1e3) return (value/1e3) + "K";
    return value;
  }
}

// Kiểm tra data sẵn sàng
let checkData3 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart3();
    clearInterval(checkData3);
  }
}, 100);
