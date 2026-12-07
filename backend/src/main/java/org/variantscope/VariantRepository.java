package org.variantscope;

import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class VariantRepository {
  final JdbcTemplate db;

  public VariantRepository(JdbcTemplate db) {
    this.db = db;
  }

  public JdbcTemplate jdbc() {
    return db;
  }

  public record Query(String where, List<Object> args) {}

  public Query query(long id, Map<String, String> p) {
    StringBuilder s = new StringBuilder(" WHERE dataset_id=?");
    List<Object> a = new ArrayList<>();
    a.add(id);
    for (String key : List.of("chrom", "type", "filter", "variantId", "ref", "alt")) {
      String v = p.get(key);
      if (v != null && !v.isBlank()) {
        s.append(" AND ")
            .append(
                Map.of("filter", "filter_value", "variantId", "variant_id").getOrDefault(key, key))
            .append("=?");
        a.add(v);
        if (key.equals("chrom")) {
          s.append(" AND CAST(chrom AS BINARY(400))=CAST(? AS BINARY(400))");
          a.add(v);
        }
      }
    }
    Long start = coordinate(p.get("start"));
    Long end = coordinate(p.get("end"));
    if (start != null && end != null && start > end) throw new IllegalArgumentException("起点不能超过终点");
    if (start != null) {
      s.append(" AND pos>=?");
      a.add(start);
    }
    if (end != null) {
      s.append(" AND pos<=?");
      a.add(end);
    }
    String qual = p.get("minQual");
    if (qual != null && !qual.isBlank()) {
      double minimum;
      try {
        minimum = Double.parseDouble(qual);
      } catch (NumberFormatException e) {
        throw new IllegalArgumentException("非法数值筛选");
      }
      if (!Double.isFinite(minimum) || minimum < 0) throw new IllegalArgumentException("筛选范围非法");
      s.append(" AND qual>=?");
      a.add(minimum);
    }
    return new Query(s.toString(), a);
  }

  private static Long coordinate(String value) {
    if (value == null || value.isBlank()) return null;
    try {
      long position = new BigDecimal(value.trim()).longValueExact();
      if (position >= 0) return position;
    } catch (NumberFormatException | ArithmeticException e) {
      throw new IllegalArgumentException("非法坐标筛选");
    }
    throw new IllegalArgumentException("筛选范围非法");
  }

  public void insert(long id, List<VcfParser.Variant> rows, List<Long> lines) {
    db.batchUpdate(
        "INSERT INTO"
            + " variants(dataset_id,line_no,chrom,pos,variant_id,ref,alt,qual,filter_value,info,format_value,sample_value,type,warning,raw_line)"
            + " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        new org.springframework.jdbc.core.BatchPreparedStatementSetter() {
          public int getBatchSize() {
            return rows.size();
          }

          public void setValues(java.sql.PreparedStatement p, int i) throws java.sql.SQLException {
            var v = rows.get(i);
            Object[] a = {
              id,
              lines.get(i),
              v.chrom(),
              v.pos(),
              v.identifier(),
              v.ref(),
              v.alt(),
              v.qual(),
              v.filter(),
              v.info(),
              v.format(),
              v.sample(),
              v.type(),
              v.warning(),
              v.raw()
            };
            for (int j = 0; j < a.length; j++) p.setObject(j + 1, a[j]);
          }
        });
  }
}
