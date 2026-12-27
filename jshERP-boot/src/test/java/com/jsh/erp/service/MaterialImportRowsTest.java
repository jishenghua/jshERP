package com.jsh.erp.service;

import com.jsh.erp.constants.ExceptionConstants;
import com.jsh.erp.utils.BaseResponseInfo;
import jxl.Workbook;
import jxl.write.Label;
import jxl.write.WritableSheet;
import jxl.write.WritableWorkbook;
import org.junit.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayOutputStream;

import static org.junit.Assert.assertEquals;
import static org.mockito.Mockito.mock;

public class MaterialImportRowsTest {

    @Test
    public void skipsEmptyRowsButValidatesPartiallyFilledRowsAtTheirOriginalPosition() throws Exception {
        BaseResponseInfo result = importRows(1);
        assertEquals(ExceptionConstants.MATERIAL_NAME_EMPTY_CODE, result.code);
        assertEquals(String.format(ExceptionConstants.MATERIAL_NAME_EMPTY_MSG, 5), result.data);
    }

    @Test
    public void appliesLimitToNonEmptyRowsOnly() throws Exception {
        assertEquals(ExceptionConstants.MATERIAL_NAME_EMPTY_CODE, importRows(1000).code);
        assertEquals(ExceptionConstants.MATERIAL_IMPORT_OVER_LIMIT_CODE, importRows(1001).code);
    }

    private BaseResponseInfo importRows(int count) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        WritableWorkbook workbook = Workbook.createWorkbook(output);
        WritableSheet sheet = workbook.createSheet("商品", 0);
        sheet.addCell(new Label(0, 0, "提示"));
        sheet.addCell(new Label(0, 1, "名称*"));
        // 第 3 行留空，第 4 行只有空格，第 5 行起有基本单位但缺少名称
        sheet.addCell(new Label(0, 3, "   "));
        for (int i = 0; i < count; i++) {
            sheet.addCell(new Label(8, 4 + i, "件"));
        }
        workbook.write();
        workbook.close();

        MaterialService service = new MaterialService();
        ReflectionTestUtils.setField(service, "depotService", mock(DepotService.class));
        ReflectionTestUtils.setField(service, "userService", mock(UserService.class));
        MockMultipartFile file = new MockMultipartFile("file", "goods.xls",
                "application/vnd.ms-excel", output.toByteArray());
        return service.importExcel(file, null);
    }
}
