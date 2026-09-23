package org.pomodoro.service.shared;

import java.util.List;

import org.springframework.data.domain.Page;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * The wire format for a page of results.
 *
 * Spring Data's PageImpl is not part of this API's contract - Spring itself warns that its JSON
 * shape is not stable across versions - so the controller maps into this instead. It also means
 * the frontend's type mirrors a class somebody wrote rather than a serialisation accident.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PageResponse<T> {

    private List<T> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;

    public static <T> PageResponse<T> from( Page<T> page ) {

        return PageResponse.<T> builder()
                .content( page.getContent() )
                .page( page.getNumber() )
                .size( page.getSize() )
                .totalElements( page.getTotalElements() )
                .totalPages( page.getTotalPages() )
                .last( page.isLast() )
                .build();
    }
}
