function drawChart8() {
  if (!globalData || !globalData.length) return;

  // 1. Lấy cột Tháng từ thời gian
  globalData.forEach(d => {
    d.Thang = d3.timeFormat("%m")(d["Thời gian tạo đơn"]); 
  });

  // 2. Tính số đơn hàng theo Nhóm hàng + Tháng
  let grouped = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])),
    d => d.Thang,
    d => d["Nhóm hàng"]
  );

  // 3. Tổng đơn theo tháng (ALL Nhóm hàng)
  let totalByMonth = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d.Thang
  );
  let totalMap = new Map(totalByMonth);

  // 4. Tạo dataset dạng {thang, group, probability, soDonHang}
  let dataset = [];
  grouped.forEach(([thang, arr]) => {
    arr.forEach(([group, orders]) => {
        dataset.push({
           thang: "Tháng " + thang,  
      group,
      soDonHang: orders.size, 
      probability: orders.size / totalMap.get(thang)
        });
    });
   });
  // 5. Gom lại theo group để vẽ nhiều line
  let dataByGroup = d3.groups(dataset, d => d.group);

  // 6. Scale + chart size
  const width = 1200, height = 500;
  const margin = { top: 50, right: 150, bottom: 50, left: 80 };

  d3.select("#chart8").selectAll("*").remove();
  const svg = d3.select("#chart8")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const x = d3.scalePoint()
    .domain([...new Set(dataset.map(d => d.thang))])
    .range([margin.left, width - margin.right])
    .padding(0.5);

  const y = d3.scaleLinear()
    .domain([0.15, d3.max(dataset, d => d.probability)]) 
    .nice()
    .range([height - margin.bottom, margin.top]);

  const color = d3.scaleOrdinal(d3.schemeTableau10)
    .domain(dataByGroup.map(([group]) => group));

  // 7. Vẽ line chart
  const line = d3.line()
    .x(d => x(d.thang))
    .y(d => y(d.probability));

  svg.selectAll(".line")
    .data(dataByGroup)
    .join("path")
    .attr("class", "line")
    .attr("fill", "none")
    .attr("stroke", d => color(d[0]))
    .attr("stroke-width", 2)
    .attr("d", d => line(d[1]));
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
  // 8. Chấm tròn + tooltip theo tháng
const tooltip = d3.select("body")
  .append("div")
  .style("position", "absolute")
  .style("background", "#fff")
  .style("border", "1px solid #999")
  .style("padding", "8px 12px")
  .style("font-size", "16px")
  .style("border-radius", "5px")
  .style("box-shadow", "0 0 5px rgba(0,0,0,0.2)")
  .style("pointer-events", "none")
  .style("display", "none");

svg.selectAll("circle")
  .data(dataset)
  .join("circle")
  .attr("cx", d => x(d.thang))
  .attr("cy", d => y(d.probability))
  .attr("r", 4)
  .attr("fill", d => color(d.group))
  .on("mouseover", function (event, d) {
    tooltip
      .style("display", "block")
      .html(`
        <div style="font-weight:bold; margin-bottom:4px">
          ${d.thang} | Nhóm hàng ${d.group}
        </div>
        <div>SL đơn bán: <b>${d.soDonHang.toLocaleString("vi-VN")}</b></div>
        <div>Xác suất bán: <b>${(d.probability * 100).toFixed(1)}%</b></div>
      `);
  })
  .on("mousemove", function (event, d) {
    tooltip
      .style("left", (event.pageX + 15) + "px")
      .style("top", (event.pageY - 20) + "px");
  })

  .on("mouseout", function () {
    tooltip.style("display", "none");
  });

  // 9. Trục X
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .style("font-size", "12px");

  // 10. Trục Y (dạng %)
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).tickFormat(d3.format(".0%")))
    .style("font-size", "12px");

  // 11. Legend
  const legend = svg.append("g")
    .attr("transform", `translate(${width - margin.right + 20},${margin.top})`);
  dataByGroup.forEach(([group], i) => {
    legend.append("circle")
      .attr("cx", 0)
      .attr("cy", i * 20)
      .attr("r", 5)
      .attr("fill", color(group));
    legend.append("text")
      .attr("x", 15)
      .attr("y", i * 20 + 5)
      .text(group)
      .style("font-size", "12px");
  });

  // 12. Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Xác suất bán hàng của Nhóm hàng theo Tháng");
}

let checkData8 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart8();
    clearInterval(checkData8);
  }
}, 100);
