function drawChart2() {
  if (!globalData || !globalData.length) return;

  // Tính tổng doanh số + số lượng SKUs theo Nhóm hàng
  let sumByNhomHang = d3.rollup(
    globalData,
    v => ({
      doanhSo: d3.sum(v, d => d["Thành tiền"]),
      soLuong: d3.sum(v, d => d["SL"])
    }),
    d => d["Nhóm hàng"]
  );

  let dataset = Array.from(sumByNhomHang, ([nhomHang, obj]) => ({
    nhomHang,
    doanhSo: obj.doanhSo,
    soLuong: obj.soLuong
  }));

  dataset.sort((a, b) => b.doanhSo - a.doanhSo);

  const width = 1200;
  const height = Math.max(dataset.length * 50, 500)
  const margin = { top: 50, right: 200, bottom: 50, left: 150 };

  d3.select("#chart2").selectAll("*").remove();

  const svg = d3.select("#chart2")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const x = d3.scaleLinear()
    .domain([0, d3.max(dataset, d => d.doanhSo)])
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(dataset.map(d => d.nhomHang))
    .range([margin.top, height - margin.bottom])
    .padding(0.2);

  const color = d3.scaleOrdinal(d3.schemeTableau10)
    .domain(dataset.map(d => d.nhomHang));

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

  // Bar
  svg.selectAll("rect")
    .data(dataset)
    .join("rect")
    .attr("x", x(0))
    .attr("y", d => y(d.nhomHang))
    .attr("width", d => x(d.doanhSo) - x(0))
    .attr("height", y.bandwidth())
    .attr("fill", d => color(d.nhomHang))
    .on("mouseover", function (event, d) {
      tooltip.transition().duration(200).style("opacity", 1);
      tooltip.html(`
        <b>Nhóm hàng: ${d.nhomHang}</b><br/>
        Doanh số bán: ${formatVND(d.doanhSo)}<br/>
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
    .attr("x", d => x(d.doanhSo) + 5)
    .attr("y", d => y(d.nhomHang) + y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .text(d => formatVND(d.doanhSo))
    .style("font-size", "14px");

  // Trục X
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(10).tickFormat(d => formatShort(d)))
    .selectAll("text")
    .style("font-size", "12px");
  x.ticks(10).forEach(tick => {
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
    .style("font-size", "12px");

  // Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Doanh số theo Nhóm hàng");

  // Format tiền VND
  function formatVND(value) {
    if (value >= 1e6) {
      return (value / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu VND";
    } else if (value >= 1e3) {
      return (value / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " nghìn VND";
    } else {
      return value + " VND";
    }
  }

  // Format số lượng
  function formatSKU(value) {
    return value.toLocaleString("vi-VN") + " SKUs";
  }

  function formatShort(value) {
    if (value >= 1e6) return (value / 1e6) + "M";
    if (value >= 1e3) return (value / 1e3) + "K";
    return value;
  }
}

// Kiểm tra data sẵn sàng
let checkData2 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart2();
    clearInterval(checkData2);
  }
}, 100);
