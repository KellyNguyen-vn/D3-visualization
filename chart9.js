function drawChart9() {
  if (!globalData || !globalData.length) return;

  // 1. Tổng số đơn theo Nhóm hàng
  let totalByGroup = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"]
  );
  let totalMap = new Map(totalByGroup);

  // 2. Số đơn theo từng Mặt hàng trong Nhóm
  let itemByGroup = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"],
    d => d["Mặt hàng"]
  );

  // 3. Chuẩn hóa dataset
  let dataset = [];
  itemByGroup.forEach(([nhom, items]) => {
    items.forEach(([matHang, soDon]) => {
      dataset.push({
        nhom,
        matHang,
        soDon,
        tongDon: totalMap.get(nhom),
        xacsuat: soDon / totalMap.get(nhom)
      });
    });
  });

  // 4. Gom theo Nhóm hàng và sắp xếp trong nhóm
  let dataByGroup = d3.groups(dataset, d => d.nhom)
    .map(([nhom, arr]) => [nhom, arr.sort((a, b) => d3.descending(a.xacsuat, b.xacsuat))]);

  const width = 500, height = 300;
  const margin = { top: 30, right: 20, bottom: 30, left: 180 };

  // Xóa chart cũ
  d3.select("#chart9").selectAll("*").remove();

  // Tiêu đề chính
  d3.select("#chart9")
    .append("h2")
    .style("text-align", "center")
    .style("margin-bottom", "24px")
    .text("Xác suất bán hàng của Mặt hàng theo Nhóm hàng");

  // Grid chứa chart con
  const container = d3.select("#chart9")
    .append("div")
    .style("display", "grid")
    .style("grid-template-columns", "repeat(3, 1fr)")
    .style("gap", "12px");

  // Tooltip chung
  const tooltip = d3.select("#chart9")
    .append("div")
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #ccc")
    .style("padding", "8px 12px")
    .style("border-radius", "6px")
    .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
    .style("font-size", "16px")
    .style("pointer-events", "none")
    .style("opacity", 0);

  // 5. Vẽ chart từng nhóm
  dataByGroup.forEach(([nhom, arr]) => {
    const chartHeight = Math.max(arr.length * 30 + margin.top + margin.bottom, 200);

    const svg = container.append("svg")
      .attr("width", width)
      .attr("height", chartHeight);

    const x = d3.scaleLinear()
      .domain([0, d3.max(arr, d => d.xacsuat) * 1.1])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
      .domain(arr.map(d => d.matHang))
      .range([margin.top, chartHeight - margin.bottom])
      .padding(0.2);

    const color = d3.scaleOrdinal(d3.schemeSet2)
      .domain(arr.map(d => d.matHang));

    // Thanh bar
    svg.selectAll("rect")
      .data(arr)
      .join("rect")
      .attr("x", margin.left)
      .attr("y", d => y(d.matHang))
      .attr("width", d => x(d.xacsuat) - margin.left)
      .attr("height", y.bandwidth())
      .attr("fill", d => color(d.matHang))
      .on("mouseover", function (event, d) {
        tooltip.transition().duration(200).style("opacity", 1);
        tooltip.html(`
          <div><b>Mặt hàng:</b> ${d.matHang}</div>
          <div><b>Nhóm hàng:</b> ${d.nhom}</div>
          <div><b>SL đơn bán:</b> ${d.soDon.toLocaleString("vi-VN")}</div>
          <div><b>Xác suất bán / Nhóm hàng:</b> ${(d.xacsuat * 100).toFixed(1)}%</div>
        `);
      })
      .on("mousemove", function (event) {
        tooltip
          .style("left", (event.pageX + 15) + "px")
          .style("top", (event.pageY - 20) + "px");
      })
      .on("mouseout", function () {
        tooltip.transition().duration(300).style("opacity", 0);
      });

    // Label %
    svg.selectAll("text.label")
      .data(arr)
      .join("text")
      .attr("class", "label")
      .attr("x", d => {
        let pos = x(d.xacsuat) + 5;
        return pos > width - margin.right ? x(d.xacsuat) - 30 : pos;
      })
      .attr("y", d => y(d.matHang) + y.bandwidth() / 2)
      .attr("dominant-baseline", "middle")
      .style("font-size", "11px")
      .style("fill", d => x(d.xacsuat) + 40 > width ? "white" : "black")
      .text(d => (d.xacsuat * 100).toFixed(1) + "%");

    // Trục X %
    svg.append("g")
      .attr("transform", `translate(0,${chartHeight - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format(".0%")))
      .selectAll("text")
      .style("font-size", "10px");
    x.ticks(5).forEach(tick => {
      svg.append("line")
        .attr("x1", x(tick))
        .attr("x2", x(tick))
        .attr("y1", margin.top)
        .attr("y2", height - margin.bottom)
        .attr("stroke", "#ccc")
        .attr("stroke-dasharray", "3,3")
        .attr("stroke-width", 1);
    });
    // Trục Y
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y))
      .selectAll("text")
      .style("font-size", "10px");

    // Tiêu đề nhóm
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "16px")
      .style("font-weight", "bold")
      .text(nhom);
  });
}

let checkData9 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart9();
    clearInterval(checkData9);
  }
}, 100);
