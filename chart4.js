function drawChart4() {
  if (!globalData || !globalData.length) return;

  // 1. Tạo cột "DayOfWeek" từ "Thời gian tạo đơn"
  const dayNames = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  globalData.forEach(d => {
    d.DayOfWeek = dayNames[d["Thời gian tạo đơn"].getDay()];
    d.DateOnly = d3.timeFormat("%Y-%m-%d")(d["Thời gian tạo đơn"]); // chỉ lấy ngày
  });

  // 2. Group theo DayOfWeek và DateOnly, tính tổng doanh thu và tổng số lượng bán mỗi ngày
  let dailyRevenueByDay = d3.rollups(
    globalData,
    v => ({
      revenue: d3.sum(v, d => d["Thành tiền"]),
      qty: d3.sum(v, d => d["SL"])  
    }),
    d => d.DayOfWeek,
    d => d.DateOnly
  );

// 3. Tính trung bình doanh thu và số lượng bán trung bình theo Thứ
  let dataset = dailyRevenueByDay.map(([day, dailyArray]) => {
    let avgRevenue = d3.mean(dailyArray, ([, obj]) => obj.revenue);
    let avgQty = d3.mean(dailyArray, ([, obj]) => obj.qty);
    return { day, avgRevenue, avgQty };
  });


  // Sắp xếp thứ tự: Thứ 2 → Chủ Nhật
  const dayOrder = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];
  dataset.sort((a,b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day));

  // 4. Kích thước chart
  const width = 1200;
  const height = 550;
  const margin = { top: 50, right: 50, bottom: 70, left: 80 };

  // Xóa svg cũ
  d3.select("#chart4").selectAll("*").remove();

  const svg = d3.select("#chart4")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // Scale X (ngày trong tuần)
  const x = d3.scaleBand()
    .domain(dataset.map(d => d.day))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  // Scale Y (doanh thu trung bình)
  const y = d3.scaleLinear()
    .domain([0, d3.max(dataset, d => d.avgRevenue)])
    .nice()
    .range([height - margin.bottom, margin.top]);

  // Màu 
  const color = d3.scaleOrdinal(d3.schemeTableau10)
    .domain(dataset.map(d => d.day));

  // Tooltip
  const tooltip = d3.select("#chart4")
    .append("div")
    .style("position", "absolute")
    .style("background", "white")
    .style("border", "1px solid #ccc")
    .style("padding", "8px")
    .style("border-radius", "5px")
    .style("font-size", "16px")
    .style("pointer-events", "none")
    .style("opacity", 0);

  // Vẽ thanh bar
  svg.selectAll("rect")
    .data(dataset)
    .join("rect")
    .attr("x", d => x(d.day))
    .attr("y", d => y(d.avgRevenue))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.avgRevenue))
    .attr("fill", d => color(d.day))
    .on("mouseover", function(event, d) {
      tooltip.style("opacity", 1)
        .html(`
          <strong>${d.day}</strong><br/>
          Doanh thu TB: ${Math.round(d.avgRevenue).toLocaleString("vi-VN")} VND<br/>
          Số lượng bán TB: ${Math.round(d.avgQty).toLocaleString("vi-VN")} SKUs
        `);
      d3.select(this).attr("opacity", 0.8);
    })
    .on("mousemove", function(event) {
      tooltip
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 20) + "px");
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0);
      d3.select(this).attr("opacity", 1);
    });

  // Label trên cột
  svg.selectAll("text.label")
    .data(dataset)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x(d.day) + x.bandwidth()/2)
    .attr("y", d => y(d.avgRevenue) - 5)
    .attr("text-anchor", "middle")
    .text(d => Math.round(d.avgRevenue).toLocaleString("vi-VN") + " VND")
    .style("font-size", "12px");

  // Trục X dưới
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .style("font-size", "12px");

  // Trục Y
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(12).tickFormat(d => Math.round(d/1e6) + "M"))
    .style("font-size", "12px");
  y.ticks(12).forEach(tick => {
    svg.append("line")
      .attr("x1", margin.left)
      .attr("x2", width - margin.right)
      .attr("y1", y(tick))
      .attr("y2", y(tick))
      .attr("stroke", "#ccc")
      .attr("stroke-dasharray", "3,3")
      .attr("stroke-width", 1);
  });

  // Tiêu đề chart
  svg.append("text")
    .attr("x", width/2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Doanh số trung bình theo Ngày trong tuần");
}

// Kiểm tra data sẵn sàng
let checkData4 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart4();
    clearInterval(checkData4);
  }
}, 100);
