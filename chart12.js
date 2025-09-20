function drawChart12() {
  if (!globalData || !globalData.length) return;

  // 1. Tính tổng doanh thu theo khách hàng
  let sumByCustomer = d3.rollup(
    globalData,
    v => d3.sum(v, d => +d["Thành tiền"]),
    d => d["Mã khách hàng"]
  );

  let df_kh = Array.from(sumByCustomer, ([maKH, doanhThu]) => ({
    maKH,
    doanhThu
  }));

  if (!df_kh.length) {
    d3.select("#chart12").html("<p style='color:#555'>Không có dữ liệu để vẽ chart 12.</p>");
    return;
  }

  // 2. Tạo bin 50K
  let maxVal = d3.max(df_kh, d => d.doanhThu);
  let binSize = 50000;
  let bins = d3.bin()
    .domain([0, maxVal])
    .thresholds(d3.range(0, maxVal + binSize, binSize))
    (df_kh.map(d => d.doanhThu));

  // 3. Setup SVG
  const width = 2500, height = 650;
  const margin = { top: 40, right: 30, bottom: 60, left: 70 };

  d3.select("#chart12").selectAll("*").remove();

  const svg = d3.select("#chart12")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // 4. Scales
  const x = d3.scaleLinear()
    .domain([0, maxVal])
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(bins, d => d.length)]).nice()
    .range([height - margin.bottom, margin.top]);

  // 5. Axis
  function formatK(v) {
    return (v / 1000) + "K";  
  }

  let xTicks = bins.map(d => d.x0);

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x)
      .tickValues(xTicks)
      .tickFormat(formatK)   
    )
    .selectAll("text")
    .style("text-anchor", "middle");

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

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
    .attr("class", "chart12-tooltip")
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #999")
    .style("padding", "6px 10px")
    .style("font-size", "12px")
    .style("border-radius", "4px")
    .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
    .style("pointer-events", "none")
    .style("opacity", 0);

  function formatVND(v) {
    return d3.format(",")(v).replace(/,/g, ".");
  }

  // 7. Vẽ histogram
  svg.selectAll("rect")
    .data(bins)
    .join("rect")
    .attr("x", d => x(d.x0) + 1)
    .attr("y", d => y(d.length))
    .attr("width", d => Math.max(0, x(d.x1) - x(d.x0) - 1))
    .attr("height", d => y(0) - y(d.length))
    .attr("fill", "steelblue")
    .on("mouseover", function(event, d) {
      tooltip.html(
        `<b>Đã chi tiêu</b> từ ${formatVND(d.x0)} đến ${formatVND(d.x1)}<br/>
         <b>Số lượng KH:</b> ${d.length}`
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

  // 8. Title
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-weight", "bold")
    .style("font-size", "24px")
    .text("Phân phối mức chi trả của khách hàng");
}

let checkData12 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart12();
    clearInterval(checkData12);
  }
}, 100);
