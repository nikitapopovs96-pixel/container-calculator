/**
 * Commercial 3D Bin Packing Engine
 * Расчет координат размещения груза в пространстве и распределение по контейнерам
 */

class ContainerPacker {
    constructor(ctnLength, ctnWidth, ctnHeight) {
        this.ctnL = ctnLength;
        this.ctnW = ctnWidth;
        this.ctnH = ctnHeight;
        this.step = 0.05; // Дискретизация пространства (шаг 5 см для баланса скорости и точности)
    }

    pack(items, strategy) {
        // Разворачиваем штучные объемы в плоский массив и сортируем
        let flatItems = this.flattenAndSort(items, strategy);
        let containers = [];

        while (flatItems.length > 0) {
            let currentContainerBoxes = [];
            
            // Инициализируем пустую 3D карту высот (Heightmap) для пола контейнера
            const gridX = Math.ceil(this.ctnL / this.step);
            const gridY = Math.ceil(this.ctnW / this.step);
            let heightMap = Array(gridX).fill().map(() => Array(gridY).fill(0));
            
            let unplacedItems = [];

            for (let item of flatItems) {
                let placed = false;

                // Сканируем площадь пола в поисках оптимального угла
                for (let x = 0; x <= gridX - Math.ceil(item.l / this.step); x++) {
                    for (let y = 0; y <= gridY - Math.ceil(item.w / this.step); y++) {
                        
                        let currentMaxH = 0;
                        let fits = true;
                        const lSteps = Math.ceil(item.l / this.step);
                        const wSteps = Math.ceil(item.w / this.step);

                        // Проверяем текущий уровень высоты в выбранном пятне застройки
                        for (let i = 0; i < lSteps; i++) {
                            for (let j = 0; j < wSteps; j++) {
                                let hAtPoint = heightMap[x + i][y + j];
                                
                                // Проверка лимита по высоте контейнера (ось Z)
                                if (hAtPoint + item.h > this.ctnH + 0.01) {
                                    fits = false;
                                    break;
                                }
                                if (hAtPoint > currentMaxH) currentMaxH = hAtPoint;
                            }
                            if (!fits) break;
                        }

                        // Если элемент проходит по габаритам высоты — фиксируем
                        if (fits) {
                            // Обновляем карту высот для всей занятой под коробку площади
                            for (let i = 0; i < lSteps; i++) {
                                for (let j = 0; j < wSteps; j++) {
                                    heightMap[x + i][y + j] = currentMaxH + item.h;
                                }
                            }

                            // Сохраняем точные пространственные координаты для 3D-отрисовки
                            currentContainerBoxes.push({
                                x: x * this.step,
                                y: y * this.step,
                                z: currentMaxH,
                                l: item.l,
                                w: item.w,
                                h: item.h,
                                color: item.color,
                                name: item.name,
                                weight: item.weight
                            });

                            placed = true;
                            break;
                        }
                    }
                    if (placed) break;
                }

                // Если коробка не влезла в текущий контейнер, отправляем её в список ожидания следующего
                if (!placed) {
                    unplacedItems.push(item);
                }
            }

            // Защита от бесконечного цикла: если ни одна коробка не поместилась вообще (крупногабарит)
            if (currentContainerBoxes.length === 0 && flatItems.length > 0) {
                console.error("Груз превышает размеры пустого контейнера");
                break;
            }

            // Калькуляция итогов для сформированного контейнера
            let totalVol = 0;
            let totalWgt = 0;
            currentContainerBoxes.forEach(b => {
                totalVol += (b.l * b.w * b.h);
                totalWgt += b.weight;
            });

            containers.push({
                boxes: currentContainerBoxes,
                volume: totalVol,
                weight: totalWgt
            });

            // Остаток груза уходит на следующую итерацию цикла для генерации "Container X"
            flatItems = unplacedItems;
        }

        return containers;
    }

    flattenAndSort(items, strategy) {
        let flat = [];
        items.forEach(group => {
            let l = group.l;
            let w = group.w;

            // Интеллектуальный авторазворот (Rotation): 
            // Разворачиваем коробку на 90 градусов, если это позволяет уместить больше штук по ширине контейнера
            if (l > w && l <= this.ctnW && (Math.floor(this.ctnW / l) > Math.floor(this.ctnW / w))) {
                let temp = l; l = w; w = temp; 
            }

            for (let i = 0; i < group.qty; i++) {
                flat.push({
                    name: group.name,
                    weight: group.weight,
                    l: l,
                    w: w,
                    h: group.h,
                    color: group.color
                });
            }
        });

        // Сортировка: "Inside to Out" требует укладки от габаритных к мелким для создания жесткого основания
        if (strategy === 'insideOut') {
            return flat.sort((a, b) => (b.l * b.w * b.h) - (a.l * a.w * a.h));
        } else {
            // "Bottom to Top" сортирует по высоте, стараясь выстилать ровные горизонтальные пласты
            return flat.sort((a, b) => a.h - b.h);
        }
    }
}