function drawChart1() {
  if (!globalData || !globalData.length) return;

  // Tính tổng doanh số và số lượng theo Mặt hàng + Nhóm hàng
  let sumByMatHang = d3.rollup(
    globalData,
    v => ({
      doanhSo: d3.sum(v, d => d["Thành tiền"]),
      soLuong: d3.sum(v, d => d["SL"]),
      nhomHang: v[0]["Nhóm hàng"]
    }),
    d => d["Mặt hàng"]
  );

  let dataset = Array.from(sumByMatHang, ([matHang, value]) => ({
    matHang,
    doanhSo: value.doanhSo,
    soLuong: value.soLuong,
    nhomHang: value.nhomHang
  }));

  // Sort theo doanh số giảm dần
  dataset.sort((a, b) => b.doanhSo - a.doanhSo);

  // Kích thước chart
  const width = 1600;
  const height = Math.max(dataset.length * 30, 500);
  const margin = { top: 50, right: 150, bottom: 100, left: 250 };

  // Xóa svg cũ
  d3.select("#chart1").selectAll("*").remove();

  const svg = d3.select("#chart1")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  // Scale X (doanh số)
  const x = d3.scaleLinear()
    .domain([0, d3.max(dataset, d => d.doanhSo)])
    .range([margin.left, width - margin.right]);

  // Scale Y (Mặt hàng)
  const y = d3.scaleBand()
    .domain(dataset.map(d => d.matHang))
    .range([margin.top, height - margin.bottom])
    .padding(0.2);

  // Màu theo Nhóm hàng
  const color = d3.scaleOrdinal(d3.schemeTableau10)
    .domain([...new Set(dataset.map(d => d.nhomHang))]);

  // Tooltip
  const tooltip = d3.select("#chart1")
    .append("div")
    .style("position", "absolute")
    .style("background", "white")
    .style("border", "1px solid #ccc")
    .style("padding", "10px")
    .style("border-radius", "5px")
    .style("font-size", "16px")  
    .style("pointer-events", "none")
    .style("opacity", 0);

  // Vẽ thanh bar
  svg.selectAll("rect")
    .data(dataset)
    .join("rect")
    .attr("x", x(0))
    .attr("y", d => y(d.matHang))
    .attr("width", d => x(d.doanhSo) - x(0))
    .attr("height", y.bandwidth())
    .attr("fill", d => color(d.nhomHang))
    .on("mouseover", function (event, d) {
      tooltip.style("opacity", 1)
        .html(
          `<b>Mặt hàng:</b> ${d.matHang}<br>
           <b>Nhóm hàng:</b> ${d.nhomHang}<br>
           <b>Doanh số bán:</b> ${formatVND(d.doanhSo)}<br>
           <b>Số lượng:</b> ${formatNumber(d.soLuong)} SKUs`
        );
      d3.select(this).attr("fill");
    })
    .on("mousemove", function (event) {
      tooltip.style("left", (event.pageX + 15) + "px")
             .style("top", (event.pageY - 20) + "px");
    })
    .on("mouseout", function (event, d) {
      tooltip.style("opacity", 0);
      d3.select(this).attr("fill", color(d.nhomHang));
    });
  function formatNumber(value) {
    return value.toLocaleString("vi-VN"); // ví dụ: 1.234
  }

  // Label trên thanh bar
  svg.selectAll("text.label")
    .data(dataset)
    .join("text")
    .attr("class", "label")
    .attr("x", d => x(d.doanhSo) + 5)
    .attr("y", d => y(d.matHang) + y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .text(d => formatVND(d.doanhSo))
    .style("font-size", "12px");

  // Trục X dưới
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x)
      .ticks(20)
      .tickFormat(d => formatShort(d))
    )
    .selectAll("text")
    .style("font-size", "12px");

    x.ticks(20).forEach(tick => {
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

  // Tiêu đề chart
  svg.append("text")
    .attr("x", width / 2)
    .attr("y", margin.top / 2)
    .attr("text-anchor", "middle")
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .text("Doanh số bán hàng theo Mặt hàng");

  // Format VND đầy đủ
  function formatVND(value) {
    if (value >= 1e9) {
      return (value / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " tỷ VND";
    } else if (value >= 1e6) {
      return (value / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu VND";
    } else if (value >= 1e3) {
      return (value / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " nghìn VND";
    } else {
      return value + " VND";
    }
  }

  // Format trục X ngắn gọn (100K, 200M...)
  function formatShort(value) {
    if (value >= 1e9) return (value / 1e9) + "B";
    if (value >= 1e6) return (value / 1e6) + "M";
    if (value >= 1e3) return (value / 1e3) + "K";
    return value;
  }
}

// Kiểm tra data
let checkData = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart1();
    clearInterval(checkData);
  }
}, 100);
