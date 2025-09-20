function drawChart11() {
  if (!globalData || !globalData.length) return;

  // 1. Tạo cột Số Lần Mua cho từng khách hàng
  let soLanMuaMap = d3.rollup(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Mã khách hàng"]
  );

  // 2. Gom lại: đếm số khách hàng duy nhất theo số lần mua
  let histMap = d3.rollup(
    Array.from(soLanMuaMap.values()),
    v => v.length,
    d => d
  );

  let histData = Array.from(histMap, ([lanMua, soKhach]) => ({
    lanMua,
    soKhach
  })).sort((a, b) => d3.ascending(a.lanMua, b.lanMua));

  if (!histData.length) {
    d3.select("#chart11").html("<p style='color:#555'>Không có dữ liệu để vẽ chart 11.</p>");
    return;
  }

  // 3. Thiết lập SVG
  const width = 1200, height = 500;
  const margin = { top: 40, right: 30, bottom: 50, left: 70 };

  d3.select("#chart11").selectAll("*").remove();

  const svg = d3.select("#chart11")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // 4. Scales
  const x = d3.scaleBand()
    .domain(histData.map(d => d.lanMua))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, d3.max(histData, d => d.soKhach)]).nice()
    .range([height - margin.bottom, margin.top]);

  // 5. Trục
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x)) // <-- giữ nguyên, hiện tất cả tick
    .selectAll("text")
    .style("font-size", "11px");

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y))
    .selectAll("text")
    .style("font-size", "11px");

  // Grid ngang
  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y)
      .tickSize(-(width - margin.left - margin.right))
      .tickFormat("")
    )
    .selectAll("line")
    .attr("stroke", "#ccc")
    .attr("stroke-dasharray", "3,3");

  // 6. Tooltip
  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "chart11-tooltip")
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #999")
    .style("padding", "6px 10px")
    .style("font-size", "16px")
    .style("border-radius", "4px")
    .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
    .style("pointer-events", "none")
    .style("opacity", 0);

  // 7. Vẽ bar
  svg.selectAll("rect")
    .data(histData)
    .join("rect")
    .attr("x", d => x(d.lanMua))
    .attr("y", d => y(d.soKhach))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.soKhach))
    .attr("fill", "skyblue")
    .on("mouseover", function(event, d) {
      tooltip.html(
        `<b>Đã mua ${d.lanMua} lần</b><br/>
        <b>Số lượng KH:</b> ${d.soKhach}`
      )
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY - 20) + "px")
      .transition().duration(100).style("opacity", 1);
    })
    .on("mousemove", function(event) {
      tooltip
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 20) + "px");
    })
    .on("mouseout", function() {
      tooltip.transition().duration(100).style("opacity", 0);
    });

  // 8. Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-weight", "bold")
    .style("font-size", "24px")
    .text("Phân phối lượt mua hàng");
}

let checkData11 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart11();
    clearInterval(checkData11);
  }
}, 100);
