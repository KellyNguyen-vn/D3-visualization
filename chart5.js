function drawChart5() {
  if (!globalData || !globalData.length) return;

  // 1. Gom dữ liệu: tổng doanh thu và tổng số lượng theo ngày
  let dailyStats = d3.rollups(
    globalData,
    v => ({
      revenue: d3.sum(v, d => d["Thành tiền"]),
      qty: d3.sum(v, d => d["SL"])
    }),
    d => d3.timeFormat("%Y-%m-%d")(d["Thời gian tạo đơn"])
  ).map(([dateStr, obj]) => {
    let date = d3.timeParse("%Y-%m-%d")(dateStr);
    return {
      date: date,
      day: +d3.timeFormat("%d")(date),   // số ngày trong tháng (1–31)
      revenue: obj.revenue,
      qty: obj.qty
    };
  });

  // 2. Tính trung bình doanh thu & số lượng cho từng ngày (01–31)
  let avgByDay = d3.rollups(
    dailyStats,
    v => ({
      avgRevenue: d3.mean(v, d => d.revenue),
      avgQty: d3.mean(v, d => d.qty)
    }),
    d => d.day
  ).map(([day, obj]) => ({
    day: day,
    avgRevenue: obj.avgRevenue,
    avgQty: obj.avgQty
  }));

  // 3. Sắp xếp theo ngày tăng dần
  avgByDay.sort((a, b) => a.day - b.day);

  // 4. Kích thước chart
  const width = 1300;
  const height = 500;
  const margin = { top: 50, right: 50, bottom: 70, left: 50 };

  d3.select("#chart5").selectAll("*").remove();

  const svg = d3.select("#chart5")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // 5. Scale
  const x = d3.scaleBand()
    .domain(avgByDay.map(d => "Ngày " + String(d.day).padStart(2, "0")))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, d3.max(avgByDay, d => d.avgRevenue)])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const color = d3.scaleOrdinal(d3.schemeTableau10);

  // 6. Tooltip
  const tooltip = d3.select("body")
    .append("div")
    .style("position", "absolute")
    .style("background", "white")
    .style("border", "1px solid #ccc")
    .style("padding", "6px 10px")
    .style("border-radius", "5px")
    .style("pointer-events", "none")
    .style("display", "none")
    .style("font-size", "16px");

  function formatShort(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(1).replace(".", ",") + " tỷ";
    if (num >= 1e6) return (num / 1e6).toFixed(1).replace(".", ",") + " tr";
    if (num >= 1e3) return (num / 1e3).toFixed(0) + "K";
    return num;
  }

  // 7. Vẽ bars
  svg.selectAll("rect")
    .data(avgByDay)
    .join("rect")
    .attr("x", d => x("Ngày " + String(d.day).padStart(2, "0")))
    .attr("y", d => y(d.avgRevenue))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.avgRevenue))
    .attr("fill", (d, i) => color(i))
    .on("mouseover", (event, d) => {
      tooltip.style("display", "block")
        .html(
          `<b>Ngày ${String(d.day).padStart(2, "0")}</b><br>` +
          `Doanh thu TB: ${Math.round(d.avgRevenue).toLocaleString("vi-VN")} VND<br>` +
          `Số lượng TB: ${Math.round(d.avgQty).toLocaleString("vi-VN")} SKUs` 
        );
    })

    .on("mousemove", event => {
      tooltip.style("left", (event.pageX + 10) + "px")
             .style("top", (event.pageY - 28) + "px");
    })
    .on("mouseout", () => tooltip.style("display", "none"));

  // 8. Labels trên cột
  svg.selectAll("text.label")
    .data(avgByDay)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x("Ngày " + String(d.day).padStart(2, "0")) + x.bandwidth() / 2)
    .attr("y", d => y(d.avgRevenue) - 5)
    .attr("text-anchor", "middle")
    .style("font-size", "11px")
    .text(d => formatShort(d.avgRevenue));

  // 9. Trục X
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .style("font-size", "11px")
    .attr("transform", "rotate(-45)")
    .attr("text-anchor", "end");

  // 10. Trục Y
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(6).tickFormat(d => Math.round(d / 1e6) + "M"))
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
  // 11. Tiêu đề
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "25px")
    .style("font-weight", "bold")
    .text("Doanh thu trung bình theo Ngày trong tháng");
}

// Gọi khi data có sẵn
let checkData5 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart5();
    clearInterval(checkData5);
  }
}, 100);
