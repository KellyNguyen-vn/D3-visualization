function drawChart6() {
  if (!globalData || !globalData.length) return;

  // 1. Tách Ngày và Giờ
  globalData.forEach(d => {
    d.DateOnly = d3.timeFormat("%Y-%m-%d")(d["Thời gian tạo đơn"]);
    d.HourOnly = d["Thời gian tạo đơn"].getHours();
  });

  // 2. Gom theo Ngày + Giờ: tính doanh thu và số lượng
  let statsByDayHour = d3.rollups(
    globalData,
    v => ({
      revenue: d3.sum(v, d => d["Thành tiền"]),
      quantity: d3.sum(v, d => d["SL"])
    }),
    d => d.DateOnly,
    d => d.HourOnly
  );

// 3. Trung bình số lượng theo Giờ (dựa trên tổng SL từng ngày+giờ)
let quantityByHour = d3.rollups(
  statsByDayHour.flatMap(([date, arr]) =>
    arr.map(([hour, stats]) => ({
      hour,
      quantity: stats.quantity
    }))
  ),
  v => d3.mean(v, d => d.quantity),
  d => d.hour
);

  // 3b. Trung bình doanh thu theo Giờ (giữ nguyên)
  let revenueByHour = d3.rollups(
    statsByDayHour.flatMap(([date, arr]) =>
      arr.map(([hour, stats]) => ({
        hour,
        revenue: stats.revenue
      }))
    ),
    v => d3.mean(v, d => d.revenue),
    d => d.hour
  );
  let avgByHour = revenueByHour.map(([hour, avgRevenue]) => {
    let quantityEntry = quantityByHour.find(([h]) => h === hour);
    let avgQuantity = quantityEntry ? quantityEntry[1] : 0;
    return {
      hour,
      avgRevenue,
      avgQuantity,
      label: `${hour}:00 - ${hour}:59`
    };
  });

  avgByHour.sort((a, b) => a.hour - b.hour);


  // 4. Kích thước chart
  const width = 1200;
  const height = 500;
  const margin = { top: 50, right: 50, bottom: 70, left: 50 };

  d3.select("#chart6").selectAll("*").remove();

  const svg = d3.select("#chart6")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // 5. Scale
  const x = d3.scaleBand()
    .domain(avgByHour.map(d => d.label))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, d3.max(avgByHour, d => d.avgRevenue)])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const color = d3.scaleOrdinal(d3.schemeTableau10);

  // 6. Hàm format
  function formatMoney(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(1).replace(".", ",") + " tỷ";
    if (num >= 1e6) return (num / 1e6).toFixed(1).replace(".", ",") + " tr";
    if (num >= 1e3) return (num / 1e3).toFixed(1).replace(".", ",") + "K";
    return num.toFixed(0);
  }

  function formatQuantity(num) {
    if (num >= 1e6) return (num / 1e6).toFixed(1).replace(".", ",") + "M";
    if (num >= 1e3) return (num / 1e3).toFixed(1).replace(".", ",") + "K";
    return num.toFixed(0);
  }

  function formatAxis(num) {
    return (num / 1e6).toFixed(1).replace(".", ",") + " M";
  }

  // 7. Tooltip
  const tooltip = d3.select("body").append("div")
    .attr("class", "tooltip")
    .style("opacity", 0)
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #ccc")
    .style("padding", "6px")
    .style("border-radius", "5px")
    .style("font-size", "16px")
    .style("pointer-events", "none");

  // 8. Vẽ bar
  svg.selectAll("rect")
    .data(avgByHour)
    .join("rect")
    .attr("x", d => x(d.label))
    .attr("y", d => y(d.avgRevenue))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.avgRevenue))
    .attr("fill", (d, i) => color(i))
    .on("mouseover", (event, d) => {
      tooltip.transition().duration(200).style("opacity", 1);
      tooltip.html(`
        <strong>Khung giờ:</strong> ${d.label}<br/>
        <strong>Doanh thu TB:</strong> ${Math.round(d.avgRevenue).toLocaleString("vi-VN")} VND<br/>
        <strong>Số lượng TB:</strong> ${Math.round(d.avgQuantity).toLocaleString("vi-VN")} SKUs
      `)
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY - 28) + "px");
    })
    .on("mousemove", event => {
      tooltip.style("left", (event.pageX + 10) + "px")
             .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", () => {
      tooltip.transition().duration(200).style("opacity", 0);
    });

  // 9. Label trên bar
  svg.selectAll("text.label")
    .data(avgByHour)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x(d.label) + x.bandwidth() / 2)
    .attr("y", d => y(d.avgRevenue) - 5)
    .attr("text-anchor", "middle")
    .style("font-size", "11px")
    .text(d => formatMoney(d.avgRevenue));

  // 10. Trục X
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .style("font-size", "11px")
    .attr("transform", "rotate(-45)")
    .style("text-anchor", "end");

  // 11. Trục Y
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(6).tickFormat(formatAxis))
    .style("font-size", "12px");
  y.ticks(6).forEach(tick => {
    svg.append("line")
      .attr("x1", margin.left)
      .attr("x2", width - margin.right)
      .attr("y1", y(tick))
      .attr("y2", y(tick))
      .attr("stroke", "#ccc")
      .attr("stroke-dasharray", "3,3")
      .attr("stroke-width", 1);
  });
  // 12. Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Doanh số & Số lượng trung bình theo Khung giờ");
}

// Gọi khi data sẵn sàng
let checkData6 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart6();
    clearInterval(checkData6);
  }
}, 100);
