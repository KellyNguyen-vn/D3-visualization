function drawChart10() {
  if (!globalData || !globalData.length) return;

  // --- tick interval config ---
  const tickDict = {
    '[BOT]Bột': 0.10,
    '[SET]Set trà': 0.05,
    '[THO]Trà hoa': 0.10,
    '[TTM]Trà mix': 0.05,
    '[TTC]Trà củ, quả sấy': 0.20
  };
  const defaultInterval = 0.10;

  // --- thêm cột Tháng nếu chưa có ---
  globalData.forEach(d => {
    if (!d['Tháng']) {
      const m = d["Thời gian tạo đơn"].getMonth() + 1;
      d['Tháng'] = 'T' + String(m).padStart(2, '0');
    }
  });

  // --- tính số đơn ---
  let monthlyCount = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"],
    d => d["Tháng"],
    d => d["Mặt hàng"]
  );

  let totalByGroupMonthRaw = d3.rollups(
    globalData,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"],
    d => d["Tháng"]
  );

  let totalMap = new Map();
  totalByGroupMonthRaw.forEach(([nhom, arrThang]) => {
    totalMap.set(nhom, new Map(arrThang));
  });

  // --- flatten dataset ---
  let dataset = [];
  monthlyCount.forEach(([nhom, arrThang]) => {
    arrThang.forEach(([thang, arrMH]) => {
      const tongDon = (totalMap.get(nhom) && totalMap.get(nhom).get(thang)) || 0;
      arrMH.forEach(([matHang, soDon]) => {
        dataset.push({
          nhom,
          thang,
          matHang,
          soDon,
          tongDon,
          xacsuat: tongDon ? (soDon / tongDon) : 0
        });
      });
    });
  });

  if (!dataset.length) {
    d3.select("#chart10").html("<p style='color:#555'>Không có dữ liệu để vẽ chart 10.</p>");
    return;
  }

  // --- group theo Nhóm ---
  let dataByGroup = d3.groups(dataset, d => d.nhom);

  // --- layout ---
  const svgWidth = 520, svgHeight = 340;
  const margin = { top: 50, right: 30, bottom: 100, left: 70 }; 
  const containerCols = 3; 

  d3.select("#chart10").selectAll("*").remove();

  d3.select("#chart10")
    .append("h2")
    .style("text-align", "center")
    .style("margin-bottom", "24px")
    .text("Xác suất bán hàng của Mặt hàng theo Nhóm hàng trong từng Tháng");

  const container = d3.select("#chart10")
    .append("div")
    .style("display", "grid")
    .style("grid-template-columns", `repeat(${containerCols}, 1fr)`)
    .style("gap", "12px");

  const orderThang = Array.from({ length: 12 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`);

  // --- tooltip (tạo 1 lần) ---
  let tooltip = d3.select("body").select(".chart10-tooltip");
  if (tooltip.empty()) {
    tooltip = d3.select("body")
      .append("div")
      .attr("class", "chart10-tooltip")
      .style("position", "absolute")
      .style("background", "#fff")
      .style("border", "1px solid #999")
      .style("width", "auto")
      .style("max-width", "400px")   
      .style("padding", "10px 14px")
      .style("font-size", "16px")
      .style("border-radius", "4px")
      .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
      .style("pointer-events", "none")
      .style("opacity", 0);
  }

  function generateTicks(min, max, step) {
    if (step <= 0) return [min, max];
    const ticks = [];
    const start = Math.ceil(min / step) * step;
    for (let v = start; v <= max + 1e-9; v = +(v + step).toFixed(12)) {
      ticks.push(+v.toFixed(12));
    }
    if (ticks.length === 0) ticks.push(min, max);
    return ticks;
  }

  // --- vẽ chart con ---
  dataByGroup.forEach(([nhom, arr]) => {
    const monthsPresent = Array.from(new Set(arr.map(d => d.thang)));
    const monthsOrdered = orderThang.filter(m => monthsPresent.includes(m));

    let byItem = d3.groups(arr, d => d.matHang)
      .map(([mh, vals]) => {
        const mapByMonth = new Map(vals.map(v => [v.thang, v]));
        const points = monthsOrdered.map(m => mapByMonth.get(m) || { thang: m, xacsuat: 0, soDon: 0 });
        return { matHang: mh, points };
      });

    const minVal = d3.min(arr, d => d.xacsuat);
    const maxVal = d3.max(arr, d => d.xacsuat);
    const interval = tickDict[nhom] !== undefined ? tickDict[nhom] : defaultInterval;
    let ymin = Math.max(0, (minVal !== undefined ? minVal - interval : 0));
    let ymax = (maxVal !== undefined ? maxVal + interval : interval);

    if (nhom === '[BOT]Bột') {
      ymin = 0.9; ymax = 1.1;
    }

    const svg = container.append("svg")
      .attr("width", svgWidth)
      .attr("height", svgHeight)
      .style("background", "#fff");

    const x = d3.scalePoint()
      .domain(monthsOrdered.length ? monthsOrdered : orderThang)
      .range([margin.left, svgWidth - margin.right])
      .padding(0.5);

    const y = d3.scaleLinear()
      .domain([ymin, ymax])
      .range([svgHeight - margin.bottom, margin.top]);

    const yTicks = generateTicks(ymin, ymax, interval);
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => (d * 100).toFixed(0) + "%"))
      .selectAll("text").style("font-size", "11px");

    svg.append("g")
      .attr("transform", `translate(0,${svgHeight - margin.bottom})`)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .style("font-size", "11px")
      .attr("transform", "rotate(45)")
      .style("text-anchor", "start");

    const xTicksForGrid = x.domain();
    xTicksForGrid.forEach(t => {
      svg.append("line")
        .attr("x1", x(t)).attr("x2", x(t))
        .attr("y1", margin.top).attr("y2", svgHeight - margin.bottom)
        .attr("stroke", "#eee").attr("stroke-width", 0.5);
    });

    const color = d3.scaleOrdinal(d3.schemeTableau10).domain(byItem.map(d => d.matHang));

    const line = d3.line()
      .defined(d => d && typeof d.xacsuat === 'number')
      .x(d => x(d.thang))
      .y(d => y(d.xacsuat))

    byItem.forEach(item => {
      svg.append("path")
        .datum(item.points)
        .attr("fill", "none")
        .attr("stroke", color(item.matHang))
        .attr("stroke-width", 2)
        .attr("d", line);

      svg.selectAll(`.dot-${CSS.escape(item.matHang)}`)
        .data(item.points)
        .join("circle")
        .attr("cx", d => x(d.thang))
        .attr("cy", d => y(d.xacsuat))
        .attr("r", 3)
        .attr("fill", color(item.matHang))
        .on("mouseover", (event, d) => {
          tooltip.html(
            `<div><b>${d.thang}</b> | <b>Mặt hàng ${item.matHang}</b>
            <div>Nhóm hàng: ${d.nhom || nhom} | SL đơn bán: ${d.soDon || 0}</div>
            <div>Xác suất bán: ${(d.xacsuat * 100).toFixed(2)}%</div>`
          )
          .style("left", (event.pageX + 12) + "px")
          .style("top", (event.pageY - 8) + "px")
          .transition().duration(120).style("opacity", 1);
        })
        .on("mousemove", (event) => {
          tooltip.style("left", (event.pageX + 12) + "px")
                 .style("top", (event.pageY - 8) + "px");
        })
        .on("mouseout", () => tooltip.transition().duration(80).style("opacity", 0));
    });

    svg.append("text")
      .attr("x", svgWidth / 2)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-weight", "700")
      .style("font-size", "16px")
      .text(nhom);
  });

  // Layout 2x3
  const currentChildren = container.selectAll("svg").size();
  for (let i = currentChildren; i < 6; i++) container.append("div");
}

let checkData10 = setInterval(() => {
  if (globalData && globalData.length) {
    drawChart10();
    clearInterval(checkData10);
  }
}, 100);
