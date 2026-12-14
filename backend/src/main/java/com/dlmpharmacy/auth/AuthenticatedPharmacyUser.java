package com.dlmpharmacy.auth;

import java.util.Collection;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/** Authenticated identity bound to the immutable app_users primary key. */
public record AuthenticatedPharmacyUser(
    UUID id,
    String username,
    String password,
    boolean active,
    String accountStatus,
    Collection<? extends GrantedAuthority> authorities
) implements UserDetails, java.io.Serializable {
    private static final long serialVersionUID = 1L;
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return username; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active && "ACTIVE".equalsIgnoreCase(accountStatus); }
}
