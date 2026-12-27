package com.jsh.erp.service;

import jxl.Workbook;
import jxl.write.Label;
import jxl.write.WritableSheet;
import jxl.write.WritableWorkbook;
import org.junit.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

import static org.junit.Assert.assertEquals;

public class MaterialServiceTest {

    @Test
    public void readsStockAfterRemarkForSingleDepot() throws Exception {
        Map<Long, BigDecimal> stock = readStock("12.5");
        assertEquals(new BigDecimal("12.5"), stock.get(1L));
    }

    @Test
    public void readsLastDepotAndKeepsExplicitZero() throws Exception {
        Map<Long, BigDecimal> stock = readStock("12.5", "", "0");
        assertEquals(2, stock.size());
        assertEquals(new BigDecimal("12.5"), stock.get(1L));
        assertEquals(BigDecimal.ZERO, stock.get(3L));
    }

    private Map<Long, BigDecimal> readStock(String... quantities) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        WritableWorkbook workbook = Workbook.createWorkbook(output);
        WritableSheet sheet = workbook.createSheet("商品", 0);
        sheet.addCell(new Label(27, 1, "备注"));
        sheet.addCell(new Label(27, 2, "测试商品"));
        Map<String, Long> depots = new HashMap<>();
        // 与商品导入模板一致，AC 列起为各仓库的期初库存
        for (int i = 0; i < quantities.length; i++) {
            String name = "仓库" + (i + 1);
            depots.put(name, i + 1L);
            sheet.addCell(new Label(28 + i, 1, name));
            sheet.addCell(new Label(28 + i, 2, quantities[i]));
        }
        workbook.write();
        workbook.close();

        Workbook input = Workbook.getWorkbook(new ByteArrayInputStream(output.toByteArray()));
        try {
            return ReflectionTestUtils.invokeMethod(new MaterialService(), "getStockMapCache",
                    input.getSheet(0), depots.size(), depots, 2);
        } finally {
            input.close();
        }
    }
}
