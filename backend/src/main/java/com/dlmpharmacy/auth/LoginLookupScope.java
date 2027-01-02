package com.dlmpharmacy.auth;

import java.util.function.Supplier;
import javax.sql.DataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Employee ID and mobile sign-in must find the employee before any business or branch is known.
 * The database normally hides pharmacy_staff until then, so this opens one short, read-only
 * transaction in which only employees that have a login account are visible.
 */
final class LoginLookupScope {
    private LoginLookupScope() {}

    static <T> T read(JdbcTemplate jdbc, Supplier<T> lookup) {
        DataSource source = jdbc.getDataSource();
        if (source == null) return lookup.get();
        TransactionTemplate transaction = new TransactionTemplate(new DataSourceTransactionManager(source));
        transaction.setReadOnly(true);
        return transaction.execute(status -> {
            jdbc.queryForObject("SELECT set_config('dlm.login_lookup','true',TRUE)", String.class);
            return lookup.get();
        });
    }
}
