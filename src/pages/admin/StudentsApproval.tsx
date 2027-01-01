import AdminPageTitle from '../../components/admin/AdminPageTitle';
import Button from '../../components/common/Button';

function StudentsApproval() {
  return (
    <div>
      <AdminPageTitle title="미승인 학생 조회">
        <div className="flex gap-[15px]">
          <Button
            color="grayFill"
            variant="m"
            radius={50}
            className="w-[164px] border border-transparent"
          >
            이전
          </Button>
          <Button
            color="grayFill"
            variant="m"
            radius={50}
            className="w-[164px] border border-transparent"
            disabled
          >
            이전
          </Button>
        </div>
      </AdminPageTitle>
    </div>
  );
}

export default StudentsApproval;
