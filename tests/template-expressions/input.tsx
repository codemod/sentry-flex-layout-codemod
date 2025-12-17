import styled from 'styled-components';

// Template expressions with dynamic values - these should NOT be transformed
const DynamicGap = styled("div")`
  display: flex;
  gap: ${theme.spacing.md};
  flex-direction: row;
`;

// Pure flex with no dynamic values - this SHOULD be transformed
const PureFlex = styled("div")`
  display: flex;
  justify-content: center;
`;

function MyComponent() {
  return (
    <DynamicGap>
      <PureFlex>
        <span>Content</span>
      </PureFlex>
    </DynamicGap>
  );
}
