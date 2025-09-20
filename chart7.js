function drawChart7() {
  if (!globalData || !globalData.length) return;

  // 1. Gom nhóm theo "Nhóm hàng" và lấy danh sách mã đơn
  let ordersByGroup = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])), 
    d => d["Nhóm hàng"]
  );

  // 2. Tính tổng số đơn hàng duy nhất toàn dataset
  let allOrders = new Set(globalData.map(d => d["Mã đơn hàng"]));
  let tongDonHang = allOrders.size;

  // 3. Tính xác suất cho từng nhóm
  let dataset = ordersByGroup.map(([group, orderSet]) => ({
    group,
    orderCount: orderSet.size,
    probability: orderSet.size / tongDonHang
  }));

  dataset.sort((a, b) => d3.descending(a.probability, b.probability));

  // 4. Kích thước chart
  const width = 1000;
  const height = 500;
  const margin = { top: 50, right: 50, bottom: 50, left: 180 };

  d3.select("#chart7").selectAll("*").remove();

  const svg = d3.select("#chart7")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // 5. Scale
  const x = d3.scaleLinear()
    .domain([0, d3.max(dataset, d => d.probability)])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(dataset.map(d => d.group))
    .range([margin.top, height - margin.bottom])
    .padding(0.3);

  const color = d3.scaleOrdinal(d3.schemeTableau10);

  // 6. Tooltip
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

  // 7. Vẽ bar ngang
  svg.selectAll("rect")
    .data(dataset)
    .join("rect")
    .attr("y", d => y(d.group))
    .attr("x", margin.left)
    .attr("height", y.bandwidth())
    .attr("width", d => x(d.probability) - margin.left)
    .attr("fill", (d, i) => color(i))
    .on("mouseover", (event, d) => {
      tooltip.transition().duration(200).style("opacity", 1);
      tooltip.html(`
        <strong>Nhóm hàng:</strong> ${d.group}<br/>
        <strong>Số đơn bán:</strong> ${d.orderCount.toLocaleString("vi-VN")}<br/>
        <strong>Xác suất bán:</strong> ${(d.probability * 100).toFixed(1).replace(".", ",")}%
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

  // 8. Label trên bar
  svg.selectAll("text.label")
    .data(dataset)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x(d.probability) + 5)
    .attr("y", d => y(d.group) + y.bandwidth() / 2)
    .attr("alignment-baseline", "middle")
    .style("font-size", "15px")
    .text(d => (d.probability * 100).toFixed(1).replace(".", ",") + "%");

  // 9. Trục X (dưới, dạng %)
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(6).tickFormat(d3.format(".0%")))
    .style("font-size", "12px");
  x.ticks(6).forEach(tick => {
    svg.append("line")
      .attr("x1", x(tick))
      .attr("x2", x(tick))
      .attr("y1", margin.top)
      .attr("y2", height - margin.bottom)
      .attr("stroke", "#ccc")
      .attr("stroke-dasharray", "3,3")
      .attr("stroke-width", 1);
  });
  // 10. Trục Y (Nhóm hàng)
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y))
    .style("font-size", "12px");

  // 11. Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Xác suất bán hàng theo Nhóm hàng");
}

// Gọi khi data sẵn sàng
let checkData7 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart7();
    clearInterval(checkData7);
  }
}, 100);
