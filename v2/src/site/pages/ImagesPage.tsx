// 이미지: Figma ❖ Image(20769:9090) — ImgSlot(비율 · 크기 · 이미지 교체) · Image Resource(Blank · Phone · Photo) · Usage Examples(ImageCard).
// 아이콘 문서와 같은 짜임: 슬롯 크기 표 → 리소스 묶음 → 사용 예시. 값은 images/images.json(Figma에서 읽은 그대로), 색 · 간격 · 글자는 DS 토큰.
import type { CSSProperties } from 'react';
import { tok } from '../../ds';
import { Icon, textStyle } from '../../ds/shared';
import { images } from '../data';
import type { ImageEntry, ImgSlotVariant } from '../data';
import { CopyBtn, Head, figmaUrl } from '../ui';

const F = images.figma.fileKey;
const byName = (n: string) => images.resource.images.find((i) => i.name === n);
const slotOf = (ratio: string, size: string) => images.slot.variants.find((v) => v.ratio === ratio && v.size === size);
const fitText = (i: ImageEntry) => (i.scaleMode === 'FILL' ? 'FILL (칸을 채우고 넘치는 쪽을 자름)' : i.scaleMode === 'FIT' ? 'FIT (다 보이게 맞춤)' : '아이콘 (슬롯 높이의 1/2, 가운데)');

/** ImgSlot 한 칸: 슬롯 크기 상자 안에 이미지를 Figma 채우기 방식대로 (Blank는 아이콘을 높이의 반으로 가운데) */
export function ImgSlotBox({ v, image, dashed }: { v: ImgSlotVariant; image: ImageEntry; dashed?: boolean }) {
  const box: CSSProperties = { width: v.width, height: v.height };
  return (
    <span className={`img-slot${dashed ? ' dashed' : ''}`} style={box} role="img" aria-label={`${images.slot.name} ${v.ratio} ${v.size} · ${image.name}`}>
      {image.url ? (
        <img src={image.url} alt="" style={{ objectFit: image.scaleMode === 'FILL' ? 'cover' : 'contain' }} />
      ) : image.icon ? (
        <Icon name={image.icon} size={v.height / 2} color={tok(image.iconColor || 'color-gray-400')} />
      ) : null}
    </span>
  );
}

export function ImagesPage() {
  const sl = images.slot;
  const res = images.resource;
  return (
    <>
      <Head
        eyebrow="Foundations"
        title="이미지"
        extra={
          <>
            <p className="lead">
              {images.description} 화면에 이미지를 넣을 때는 <code>{sl.name}</code>으로 비율과 크기를 정하고, 안의 이미지를 아래 리소스 {res.images.length}개 중 하나로 바꿔 씁니다. 이름 · 키는 Figma 원본 그대로입니다.
            </p>
            <div className="meta">
              <a className="chip" href={figmaUrl(F, images.figma.nodeId)} target="_blank" rel="noopener">
                Figma DS 라이브러리 ❖ Image ↗
              </a>
            </div>
          </>
        }
      />

      <h2 id="img-slot">
        {sl.name} <span className="count">{sl.variants.length}</span>
      </h2>
      <p className="note">
        {sl.description}{' '}
        <a href={figmaUrl(F, sl.nodeId)} target="_blank" rel="noopener">
          Figma ↗
        </a>
      </p>
      <ul className="slot-list">
        {sl.props.map((p) => (
          <li key={p.name}>
            <b>{p.name}</b>
            <span>
              {p.type === 'instanceSwap' ? '이미지 교체' : '변형'} · {p.options.join(' · ')} (기본 {p.default})
            </span>
          </li>
        ))}
      </ul>
      {/* 크기 줄마다 리소스 셋을 넣어 본 모습. 점선 상자 = 슬롯 크기 */}
      <div className="table-wrap">
        <table className="data slot-table img-slot-table">
          <thead>
            <tr>
              <th>ratio · size</th>
              <th>폭 × 높이</th>
              {res.images.map((i) => (
                <th key={i.name}>{i.name}</th>
              ))}
              <th>변형 키</th>
            </tr>
          </thead>
          <tbody>
            {sl.variants.map((v) => (
              <tr key={v.nodeId}>
                <td className="slot-px">
                  {v.ratio} · {v.size}
                </td>
                <td className="slot-px">
                  {v.width} × {v.height}
                </td>
                {res.images.map((i) => (
                  <td key={i.name} className="slot-ex">
                    <ImgSlotBox v={v} image={i} dashed />
                  </td>
                ))}
                <td>
                  <CopyBtn value={v.key} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        세트 키 <CopyBtn value={sl.key} />
      </p>

      <h2 id="img-resource">
        Image Resource <span className="count">{res.images.length}</span>
      </h2>
      <p className="note">
        {res.description}{' '}
        <a href={figmaUrl(F, res.nodeId)} target="_blank" rel="noopener">
          Figma ↗
        </a>
      </p>
      {res.groups.map((g) => {
        const items = res.images.filter((i) => i.group === g);
        if (!items.length) return null;
        return (
          <div key={g}>
            <h3>
              {g} <span className="count">{items.length}</span>
            </h3>
            <div className="img-res">
              {items.map((i) => (
                <div key={i.key} className="img-res-card">
                  <div className="img-res-stage">
                    <ImgSlotBox v={{ ratio: '', size: '', width: i.size[0], height: i.size[1], nodeId: i.nodeId, key: i.key }} image={i} />
                  </div>
                  <dl className="dl">
                    <dt>이름</dt>
                    <dd>
                      <b>{i.name}</b> <span className="note">{i.figmaName}</span>
                    </dd>
                    <dt>기준 크기</dt>
                    <dd className="mono">
                      {i.size[0]} × {i.size[1]}
                    </dd>
                    <dt>채우기</dt>
                    <dd>{fitText(i)}</dd>
                    <dt>{i.file ? '파일' : '아이콘'}</dt>
                    <dd>{i.file ? <CopyBtn value={`images/${i.file}`} /> : <CopyBtn value={i.icon || ''} />}</dd>
                    <dt>노드 ID</dt>
                    <dd>
                      <CopyBtn value={i.nodeId} />{' '}
                      <a href={figmaUrl(F, i.nodeId)} target="_blank" rel="noopener" aria-label={`${i.name} Figma에서 열기`}>
                        ↗
                      </a>
                    </dd>
                    <dt>컴포넌트 키</dt>
                    <dd>
                      <CopyBtn value={i.key} />
                    </dd>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <h2 id="img-examples">
        Usage Examples <span className="count">{images.examples.items.length}</span>
      </h2>
      <p className="note">
        {images.examples.description}{' '}
        <a href={figmaUrl(F, images.examples.nodeId)} target="_blank" rel="noopener">
          Figma ↗
        </a>
      </p>
      <div className="img-examples">
        {images.examples.items.map((e) => {
          const v = slotOf(e.ratio, e.size);
          const img = byName(e.image);
          if (!v || !img) return null;
          return (
            <figure key={e.nodeId}>
              {/* ImageCard: Figma 값 그대로 (흰 면 · gray/100 테두리 · 모서리 12 · 안쪽 12/16 · 사이 8 · title/14/600) */}
              <div
                className="img-card"
                style={{
                  background: tok('color-white'),
                  border: `${tok('border-width-thin')} solid ${tok('color-gray-100')}`,
                  borderRadius: tok('radius-large'),
                  padding: `${tok('space-12')} ${tok('space-16')}`,
                  gap: tok('space-8'),
                }}
              >
                <ImgSlotBox v={v} image={img} />
                <span style={{ ...textStyle('title-14-600'), color: tok('color-gray-900') }}>{e.title}</span>
              </div>
              <figcaption>
                {e.name} · {sl.name} {e.ratio} · {e.size} · {e.image}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}
